import { Redis } from "@upstash/redis";

// View counts and the tweet cache are optional: without a working token the
// site still renders, with views at 0.
const client = process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({
      url:
        process.env.UPSTASH_REDIS_REST_URL ??
        "https://popular-pangolin-42411.upstash.io",
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  : null;

async function safe<T>(fallback: T, run: (r: Redis) => Promise<T>) {
  if (!client) return fallback;
  try {
    return await run(client);
  } catch (error) {
    console.error("redis error", error);
    return fallback;
  }
}

const redis = {
  hgetall: <T extends Record<string, unknown>>(key: string) =>
    safe<T | null>(null, r => r.hgetall<T>(key)),
  hget: <T>(key: string, field: string) =>
    safe<T | null>(null, r => r.hget<T>(key, field)),
  hincrby: (key: string, field: string, by: number) =>
    safe(0, r => r.hincrby(key, field, by)),
  get: <T>(key: string) => safe<T | null>(null, r => r.get<T>(key)),
  set: (key: string, value: unknown) =>
    safe<unknown>(null, r => r.set(key, value)),
};

export default redis;
