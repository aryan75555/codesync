const { redisClient } = require('../config/redis');
const logger = require('../utils/logger');

const HISTORY_CAP = 200;
const CHAT_CAP = 100;
const ROOM_TTL_SEC = parseInt(process.env.ROOM_INACTIVE_TIMEOUT_MS || '3600000') / 1000;

const metaKey = (id) => `room:${id}:meta`;
const usersKey = (id) => `room:${id}:users`;
const histKey = (id) => `room:${id}:history`;
const chatKey = (id) => `room:${id}:chat`;

async function refreshTTL(roomId) {
  await Promise.all([
    redisClient.expire(metaKey(roomId), ROOM_TTL_SEC),
    redisClient.expire(usersKey(roomId), ROOM_TTL_SEC),
    redisClient.expire(histKey(roomId), ROOM_TTL_SEC),
    redisClient.expire(chatKey(roomId), ROOM_TTL_SEC),
  ]);
}

async function createRoom(roomId, ownerId, language = 'javascript') {
  const meta = {
    code: `// Welcome to room ${roomId}\n// Start coding!\n`,
    language,
    createdAt: Date.now(),
    ownerId,
  };

  await redisClient.hset(metaKey(roomId), meta);
  await refreshTTL(roomId);
  logger.info(`Room created: ${roomId} by ${ownerId}`);
  return meta;
}

async function roomExists(roomId) {
  const count = await redisClient.exists(metaKey(roomId));
  return count > 0;
}

async function getRoomMeta(roomId) {
  const meta = await redisClient.hgetall(metaKey(roomId));
  if (!meta || Object.keys(meta).length === 0) return null;
  return meta;
}

async function updateCode(roomId, code, language) {
  await redisClient.hset(metaKey(roomId), { code, language });
  await refreshTTL(roomId);
}

async function addUser(roomId, socketId, user) {
  await redisClient.hset(usersKey(roomId), socketId, JSON.stringify(user));
  await refreshTTL(roomId);
}

async function removeUser(roomId, socketId) {
  await redisClient.hdel(usersKey(roomId), socketId);
  const remaining = await redisClient.hlen(usersKey(roomId));
  return remaining;
}

async function getUsers(roomId) {
  const raw = await redisClient.hgetall(usersKey(roomId));
  if (!raw) return [];
  return Object.values(raw).map((v) => JSON.parse(v));
}

async function pushHistory(roomId, change) {
  const key = histKey(roomId);
  await redisClient.lpush(key, JSON.stringify(change));
  await redisClient.ltrim(key, 0, HISTORY_CAP - 1);
  await redisClient.expire(key, ROOM_TTL_SEC);
}

async function getHistory(roomId, n = 50) {
  const raw = await redisClient.lrange(histKey(roomId), 0, n - 1);
  return raw.map((v) => JSON.parse(v));
}

async function pushChat(roomId, msg) {
  const key = chatKey(roomId);
  await redisClient.rpush(key, JSON.stringify(msg));
  await redisClient.ltrim(key, -CHAT_CAP, -1);
  await redisClient.expire(key, ROOM_TTL_SEC);
}

async function getChat(roomId) {
  const raw = await redisClient.lrange(chatKey(roomId), 0, -1);
  return raw.map((v) => JSON.parse(v));
}

async function deleteRoom(roomId) {
  await Promise.all([
    redisClient.del(metaKey(roomId)),
    redisClient.del(usersKey(roomId)),
    redisClient.del(histKey(roomId)),
    redisClient.del(chatKey(roomId)),
  ]);
  logger.info(`Room deleted: ${roomId}`);
}

module.exports = {
  createRoom,
  roomExists,
  getRoomMeta,
  updateCode,
  addUser,
  removeUser,
  getUsers,
  pushHistory,
  getHistory,
  pushChat,
  getChat,
  deleteRoom,
};
