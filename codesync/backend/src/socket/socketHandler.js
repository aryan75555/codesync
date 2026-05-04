const { v4: uuidv4 } = require('uuid');
const roomService = require('../services/roomService');
const { redisClient, redisSub } = require('../config/redis');
const logger = require('../utils/logger');

const MAX_USERS = parseInt(process.env.MAX_USERS_PER_ROOM || '20');

const socketMeta = new Map();

const CHANNEL = (roomId) => `room:${roomId}`;

function initSocket(io) {

  redisSub.psubscribe('room:*', (err) => {
    if (err) logger.error(`Redis psubscribe error: ${err.message}`);
    else logger.info('Redis pub/sub bridge active (pattern: room:*)');
  });

  redisSub.on('pmessage', (_pattern, channel, message) => {

    const roomId = channel.replace('room:', '');
    try {
      const { event, payload } = JSON.parse(message);

      if (payload._exclude) {
        const excludeId = payload._exclude;
        const { _exclude, ...cleanPayload } = payload;

        const socketsInRoom = io.sockets.adapter.rooms.get(roomId);
        if (socketsInRoom) {
          for (const socketId of socketsInRoom) {
            if (socketId !== excludeId) {
              io.to(socketId).emit(event, cleanPayload);
            }
          }
        }
      } else {

        io.to(roomId).emit(event, payload);
      }
    } catch (e) {
      logger.error(`pmessage parse error: ${e.message}`);
    }
  });

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    socket.on('join-room', async ({ roomId, username, color }) => {
      try {
        if (!roomId || !username) {
          return socket.emit('error', { message: 'roomId and username are required' });
        }

        username = String(username).trim().slice(0, 32);
        color = color || randomColor();

        const exists = await roomService.roomExists(roomId);
        if (!exists) {
          await roomService.createRoom(roomId, username);
        }

        const users = await roomService.getUsers(roomId);
        if (users.length >= MAX_USERS) {
          return socket.emit('error', { message: `Room is full (max ${MAX_USERS} users)` });
        }

        const user = { socketId: socket.id, username, color, joinedAt: Date.now() };
        await roomService.addUser(roomId, socket.id, user);
        socketMeta.set(socket.id, { roomId, username, color });

        socket.join(roomId);

        const [meta, updatedUsers, history, chat] = await Promise.all([
          roomService.getRoomMeta(roomId),
          roomService.getUsers(roomId),
          roomService.getHistory(roomId, 50),
          roomService.getChat(roomId),
        ]);

        socket.emit('room-joined', { roomId, meta, users: updatedUsers, history, chat });

        await publish(roomId, 'user-joined', { user });
        await publish(roomId, 'users-update', { users: updatedUsers });

        logger.info(`${username} joined room ${roomId} (${updatedUsers.length} users)`);
      } catch (err) {
        logger.error(`join-room error: ${err.message}`);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    socket.on('code-change', async ({ roomId, delta, fullCode, language, version }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.roomId !== roomId) return;

      try {

        await roomService.updateCode(roomId, fullCode, language);

        const change = {
          id: uuidv4(),
          authorId: socket.id,
          authorName: meta.username,
          delta,
          language,
          version,
          ts: Date.now(),
        };
        await roomService.pushHistory(roomId, change);

        await publishExclude(roomId, socket.id, 'code-update', {
          delta,
          fullCode,
          language,
          version,
          authorId: socket.id,
        });
      } catch (err) {
        logger.error(`code-change error: ${err.message}`);
      }
    });

    socket.on('cursor-move', async ({ roomId, position }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.roomId !== roomId) return;

      await publishExclude(roomId, socket.id, 'cursor-update', {
        socketId: socket.id,
        username: meta.username,
        color: meta.color,
        position,
      }).catch(() => {});
    });

    socket.on('selection-change', async ({ roomId, selection }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.roomId !== roomId) return;

      await publishExclude(roomId, socket.id, 'selection-update', {
        socketId: socket.id,
        username: meta.username,
        color: meta.color,
        selection,
      }).catch(() => {});
    });

    socket.on('chat-message', async ({ roomId, message }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta || meta.roomId !== roomId) return;

      const trimmed = String(message || '').trim().slice(0, 500);
      if (!trimmed) return;

      const msg = {
        id: uuidv4(),
        socketId: socket.id,
        username: meta.username,
        color: meta.color,
        text: trimmed,
        ts: Date.now(),
      };

      try {
        await roomService.pushChat(roomId, msg);

        await publish(roomId, 'chat-update', { message: msg });
      } catch (err) {
        logger.error(`chat-message error: ${err.message}`);
      }
    });

    socket.on('typing-start', async ({ roomId }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      await publishExclude(roomId, socket.id, 'typing-update', {
        socketId: socket.id, username: meta.username, isTyping: true,
      }).catch(() => {});
    });

    socket.on('typing-stop', async ({ roomId }) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;
      await publishExclude(roomId, socket.id, 'typing-update', {
        socketId: socket.id, username: meta.username, isTyping: false,
      }).catch(() => {});
    });

    socket.on('request-sync', async ({ roomId }) => {
      try {
        const meta = await roomService.getRoomMeta(roomId);
        if (meta) socket.emit('room-joined', { roomId, meta, users: await roomService.getUsers(roomId) });
      } catch {}
    });

    socket.on('disconnect', async (reason) => {
      const meta = socketMeta.get(socket.id);
      if (!meta) return;

      const { roomId, username } = meta;
      socketMeta.delete(socket.id);

      try {
        const remaining = await roomService.removeUser(roomId, socket.id);
        logger.info(`${username} left room ${roomId} (${remaining} remaining) — ${reason}`);

        const users = await roomService.getUsers(roomId);
        await publish(roomId, 'user-left', { socketId: socket.id, username });
        await publish(roomId, 'users-update', { users });

        if (remaining === 0) {
          await roomService.deleteRoom(roomId);
        }
      } catch (err) {
        logger.error(`disconnect cleanup error: ${err.message}`);
      }
    });
  });
}

async function publish(roomId, event, payload) {
  await redisClient.publish(CHANNEL(roomId), JSON.stringify({ event, payload }));
}

async function publishExclude(roomId, excludeSocketId, event, payload) {
  await redisClient.publish(
    CHANNEL(roomId),
    JSON.stringify({ event, payload: { ...payload, _exclude: excludeSocketId } })
  );
}

function randomColor() {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
    '#BB8FCE', '#85C1E9', '#82E0AA', '#F1948A',
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

module.exports = { initSocket };
