const rateLimit = require('express-rate-limit');
const { getRedisClient } = require('../services/cache/redisClient');
const config = require('../config/env');

/**
 * Custom Redis-backed store for express-rate-limit that gracefully
 * falls back to in-memory counting whenever Redis is unavailable.
 */
class ResilientRedisStore {
  constructor(prefix, windowMs) {
    this.prefix = prefix;
    this.windowMs = windowMs;
    this.memoryHits = new Map();
  }

  async increment(key) {
    const redis = getRedisClient();
    const fullKey = `${this.prefix}:${key}`;

    if (redis) {
      try {
        const count = await redis.incr(fullKey);
        if (count === 1) {
          await redis.pExpire(fullKey, this.windowMs);
        }
        const ttlMs = await redis.pTTL(fullKey);
        return {
          totalHits: count,
          resetTime: new Date(Date.now() + Math.max(ttlMs, 1000)),
        };
      } catch {
        // Fall through to memory store on transient Redis error
      }
    }

    const now = Date.now();
    const entry = this.memoryHits.get(fullKey);
    if (!entry || entry.resetAt <= now) {
      const resetAt = now + this.windowMs;
      this.memoryHits.set(fullKey, { count: 1, resetAt });
      return { totalHits: 1, resetTime: new Date(resetAt) };
    }
    entry.count += 1;
    return { totalHits: entry.count, resetTime: new Date(entry.resetAt) };
  }

  async decrement(key) {
    const redis = getRedisClient();
    const fullKey = `${this.prefix}:${key}`;
    if (redis) {
      try {
        await redis.decr(fullKey);
        return;
      } catch {
        // ignore
      }
    }
    const entry = this.memoryHits.get(fullKey);
    if (entry && entry.count > 0) {
      entry.count -= 1;
    }
  }

  async resetKey(key) {
    const redis = getRedisClient();
    const fullKey = `${this.prefix}:${key}`;
    if (redis) {
      try {
        await redis.del(fullKey);
      } catch {
        // ignore
      }
    }
    this.memoryHits.delete(fullKey);
  }
}

const createLimiter = ({ prefix, windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max: config.nodeEnv === 'test' ? 1000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    store: new ResilientRedisStore(prefix, windowMs),
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        status: 'fail',
        message,
      });
    },
  });

const authLimiter = createLimiter({
  prefix: 'rl:auth',
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

const aiLimiter = createLimiter({
  prefix: 'rl:ai',
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'AI assistant rate limit reached. Please wait a few minutes before trying again.',
});

const apiLimiter = createLimiter({
  prefix: 'rl:api',
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: 'Too many requests. Please slow down and try again shortly.',
});

module.exports = {
  authLimiter,
  aiLimiter,
  apiLimiter,
};
