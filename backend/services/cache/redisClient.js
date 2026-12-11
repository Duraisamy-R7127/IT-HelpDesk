const { createClient } = require('redis');
const config = require('../../config/env');

let client = null;
let isReady = false;

const initRedis = async () => {
  if (!config.redisUrl || config.nodeEnv === 'test') {
    if (config.nodeEnv !== 'test') {
      console.warn('REDIS_URL is not configured. Running without Redis cache.');
    }
    return false;
  }

  try {
    client = createClient({
      url: config.redisUrl,
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 3) {
            return false;
          }
          return Math.min(retries * 200, 1000);
        },
      },
    });

    client.on('ready', () => {
      isReady = true;
      console.log('Redis connected and ready');
    });

    client.on('error', (err) => {
      isReady = false;
      console.warn('Redis unavailable:', err.message);
    });

    client.on('end', () => {
      isReady = false;
    });

    await client.connect();
    return true;
  } catch (err) {
    isReady = false;
    console.warn('Redis initialization failed, continuing without cache:', err.message);
    return false;
  }
};

const getCache = async (key) => {
  if (!isReady || !client) return null;
  try {
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
};

const setCache = async (key, value, ttlSeconds = 120) => {
  if (!isReady || !client) return false;
  try {
    await client.setEx(key, ttlSeconds, JSON.stringify(value));
    return true;
  } catch (err) {
    return false;
  }
};

const deleteCache = async (key) => {
  if (!isReady || !client) return false;
  try {
    await client.del(key);
    return true;
  } catch (err) {
    return false;
  }
};

const deleteCachePattern = async (pattern) => {
  if (!isReady || !client) return false;
  try {
    const keys = [];
    for await (const key of client.scanIterator({ MATCH: pattern, COUNT: 100 })) {
      keys.push(key);
    }
    if (keys.length > 0) {
      await client.del(keys);
    }
    return true;
  } catch (err) {
    return false;
  }
};

const invalidateDashboardCache = async () => {
  await deleteCachePattern('dashboard:*');
};

const invalidateKnowledgeCache = async () => {
  await deleteCachePattern('kb:*');
};

const getRedisStatus = () => ({
  configured: Boolean(config.redisUrl),
  connected: isReady,
});

const getRedisClient = () => (isReady ? client : null);

const closeRedis = async () => {
  if (client && isReady) {
    try {
      await client.quit();
    } catch {
      // ignore close errors
    }
  }
  isReady = false;
};

module.exports = {
  initRedis,
  getCache,
  setCache,
  deleteCache,
  deleteCachePattern,
  invalidateDashboardCache,
  invalidateKnowledgeCache,
  getRedisStatus,
  getRedisClient,
  closeRedis,
};
