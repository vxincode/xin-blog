import Redis from "ioredis";
import { env } from "@/server/env";

const globalForRedis = globalThis as unknown as { redis?: Redis };

function createClient() {
  const client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 2,
    connectTimeout: 3000,
    enableOfflineQueue: false,
  });
  // 缓存与限流都是"尽力而为"，Redis 故障不应让站点不可用
  client.on("error", (error) => {
    if (process.env.NODE_ENV !== "test") {
      console.warn("[redis]", error.message);
    }
  });
  return client;
}

export const redis = globalForRedis.redis ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}

async function ensureConnected() {
  if (redis.status === "wait") {
    await redis.connect();
  }
}

/** 读取缓存，Redis 不可用时返回 null */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    await ensureConnected();
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  try {
    await ensureConnected();
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch {
    // 忽略
  }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await ensureConnected();
    await redis.del(...keys);
  } catch {
    // 忽略
  }
}

/** 尝试获取一次性锁（用于防重复提交 / 并发任务），成功返回 true */
export async function acquireLock(key: string, ttlSeconds: number): Promise<boolean> {
  try {
    await ensureConnected();
    const result = await redis.set(key, "1", "EX", ttlSeconds, "NX");
    return result === "OK";
  } catch {
    return false;
  }
}

/** 释放一次性锁（acquireLock 拿到的锁，用完要主动释放） */
export async function releaseLock(key: string): Promise<void> {
  try {
    await ensureConnected();
    await redis.del(key);
  } catch {
    // 忽略：锁有 TTL，到期自动释放
  }
}

/** 24 小时内是否已经做过某件事（浏览去重），返回 true 表示首次 */
export async function markOnce(key: string, ttlSeconds: number): Promise<boolean> {
  try {
    await ensureConnected();
    const result = await redis.set(key, "1", "EX", ttlSeconds, "NX");
    return result === "OK";
  } catch {
    // Redis 不可用时不做去重，避免功能失效
    return true;
  }
}
