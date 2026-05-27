const { createClient } = require('redis');
require('dotenv').config();

let redisClient = null;

async function getRedisClient() {
  if (redisClient && redisClient.isOpen) return redisClient;

  redisClient = createClient({
    socket: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379
    },
    password: process.env.REDIS_PASSWORD || undefined
  });

  redisClient.on('error', (err) => {
    console.error('[Redis] 连接错误:', err.message);
  });

  redisClient.on('connect', () => {
    console.log('[Redis] 连接成功');
  });

  await redisClient.connect();
  return redisClient;
}

async function cacheGet(key) {
  try {
    const client = await getRedisClient();
    const val = await client.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttl = 3600) {
  try {
    const client = await getRedisClient();
    await client.set(key, JSON.stringify(value), { EX: ttl });
  } catch {
    // 缓存写失败不影响主流程
  }
}

async function cacheDel(key) {
  try {
    const client = await getRedisClient();
    await client.del(key);
  } catch {
    // ignore
  }
}

module.exports = { getRedisClient, cacheGet, cacheSet, cacheDel };
