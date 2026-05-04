require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');

const logger = require('./utils/logger');
const { redisClient, redisSub } = require('./config/redis');
const { apiLimiter } = require('./middleware/rateLimiter');
const routes = require('./routes');
const { initSocket } = require('./socket/socketHandler');

const PORT = process.env.PORT || 4000;
const CORS_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

const app = express();

app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: CORS_ORIGINS, methods: ['GET', 'POST', 'DELETE'], credentials: true }));
app.use(express.json({ limit: '256kb' }));
app.use('/api', apiLimiter, routes);

app.use((err, _req, res, _next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: CORS_ORIGINS, methods: ['GET', 'POST'] },

  pingTimeout: 20000,
  pingInterval: 25000,
  upgradeTimeout: 10000,
  maxHttpBufferSize: 1e6,
  transports: ['websocket', 'polling'],
});

initSocket(io);

async function start() {

  try {
    await redisClient.ping();
    logger.info('✅ Redis connected');
  } catch (err) {
    logger.error(`❌ Redis connection failed: ${err.message}`);
    logger.warn('Continuing without Redis — state will be in-memory only');
  }

  server.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
    logger.info(`   CORS origins: ${CORS_ORIGINS.join(', ')}`);
  });
}

async function shutdown(signal) {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    await redisClient.quit().catch(() => {});
    await redisSub.quit().catch(() => {});
    logger.info('Server closed');
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => logger.error(`Unhandled rejection: ${err}`));

start();
