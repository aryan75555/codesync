const { v4: uuidv4 } = require('uuid');
const roomService = require('../services/roomService');
const logger = require('../utils/logger');

const ROOM_ID_REGEX = /^[a-zA-Z0-9_-]{4,32}$/;
const MAX_USERS = parseInt(process.env.MAX_USERS_PER_ROOM || '20');

async function createRoom(req, res) {
  try {
    const { username, language = 'javascript' } = req.body;
    if (!username || username.trim().length < 1) {
      return res.status(400).json({ error: 'username is required' });
    }

    const roomId = uuidv4().slice(0, 8);
    const meta = await roomService.createRoom(roomId, username.trim(), language);

    logger.info(`REST createRoom: ${roomId} by ${username}`);
    res.status(201).json({ roomId, ...meta });
  } catch (err) {
    logger.error(`createRoom error: ${err.message}`);
    res.status(500).json({ error: 'Failed to create room' });
  }
}

async function getRoom(req, res) {
  try {
    const { roomId } = req.params;
    if (!ROOM_ID_REGEX.test(roomId)) {
      return res.status(400).json({ error: 'Invalid roomId format' });
    }

    const meta = await roomService.getRoomMeta(roomId);
    if (!meta) return res.status(404).json({ error: 'Room not found' });

    const users = await roomService.getUsers(roomId);
    res.json({ roomId, ...meta, users, userCount: users.length, maxUsers: MAX_USERS });
  } catch (err) {
    logger.error(`getRoom error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch room' });
  }
}

async function getRoomHistory(req, res) {
  try {
    const { roomId } = req.params;
    const history = await roomService.getHistory(roomId, 50);
    res.json({ history });
  } catch (err) {
    logger.error(`getHistory error: ${err.message}`);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
}

module.exports = { createRoom, getRoom, getRoomHistory };
