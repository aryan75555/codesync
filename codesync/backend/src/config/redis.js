const Redis = require('ioredis');
const logger = require('../utils/logger');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

const commonOptions = {
  retryStrategy: (times) => {

    const delay = Math.min(times * 200, 10000);
    logger.warn(`Redis reconnecting in ${delay}ms (attempt ${times})`);
    return delay;
  },
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  lazyConnect: false,
};

const redisClient = new Redis(REDIS_URL, {
  ...commonOptions,
  connectionName: 'main',
});

const redisSub = new Redis(REDIS_URL, {
  ...commonOptions,
  connectionName: 'sub',
});

redisClient.on('ready', () => logger.info('✅ Redis main client ready'));
redisClient.on('error', (err) => logger.error(`Redis main error: ${err.message}`));

redisSub.on('ready', () => logger.info('✅ Redis sub client ready'));
redisSub.on('error', (err) => logger.error(`Redis sub error: ${err.message}`));

module.exports = { redisClient, redisSub };
