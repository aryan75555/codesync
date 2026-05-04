const MAX_CODE_LENGTH = 50_000;
const MAX_USERNAME_LENGTH = 32;
const ROOM_ID_REGEX = /^[a-zA-Z0-9_-]{4,32}$/;

function validateExecution(req, res, next) {
  const { code, language } = req.body;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'code is required and must be a string' });
  }
  if (code.length > MAX_CODE_LENGTH) {
    return res.status(400).json({ error: `code exceeds max length (${MAX_CODE_LENGTH} chars)` });
  }
  if (!language || typeof language !== 'string') {
    return res.status(400).json({ error: 'language is required' });
  }

  const supported = ['javascript'];
  if (!supported.includes(language.toLowerCase())) {
    return res.status(400).json({ error: `language not supported. Supported: ${supported.join(', ')}` });
  }

  next();
}

function validateRoomJoin(req, res, next) {
  const { roomId, username } = req.body;

  if (!roomId || !ROOM_ID_REGEX.test(roomId)) {
    return res.status(400).json({ error: 'roomId must be 4-32 alphanumeric/dash/underscore chars' });
  }
  if (!username || typeof username !== 'string' || username.trim().length < 1) {
    return res.status(400).json({ error: 'username is required' });
  }
  if (username.length > MAX_USERNAME_LENGTH) {
    return res.status(400).json({ error: `username max ${MAX_USERNAME_LENGTH} chars` });
  }

  next();
}

module.exports = { validateExecution, validateRoomJoin };
