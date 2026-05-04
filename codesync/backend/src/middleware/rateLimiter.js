const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max: parseInt(process.env.RATE_LIMIT_MAX || '200'),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit hit: ${req.ip} → ${req.path}`);
    res.status(429).json({ error: 'Too many requests. Please slow down.' });
  },
});

const execLimiter = rateLimit({
  windowMs: 60_000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Exec rate limit hit: ${req.ip}`);
    res.status(429).json({ error: 'Too many execution requests. Wait a moment.' });
  },
});

module.exports = { apiLimiter, execLimiter };
