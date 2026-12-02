import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "@/lib/redis";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

export function getClientIp(headers: Headers): string {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

/**
 * Rate limiter hybrid: memakai Upstash Redis (sliding window) di production/Vercel
 * dan otomatis fallback ke in-memory Map bila Redis belum dikonfigurasi atau gagal dihubungi.
 */
export function createRateLimiter({
  windowMs,
  max,
  maxKeys = 500,
  prefix = "tfs_rl",
}: {
  windowMs: number;
  max: number;
  maxKeys?: number;
  prefix?: string;
}) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  const upstashLimiter = redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(max, `${windowSec} s`),
        prefix: `${prefix}:${max}:${windowSec}s`,
        analytics: false,
      })
    : null;

  function checkInMemory(key: string, now = Date.now()): RateLimitResult {
    if (buckets.size > maxKeys) {
      for (const [k, entry] of buckets) {
        if (entry.resetAt <= now) buckets.delete(k);
      }
    }

    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (current.count >= max) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }

  return async function check(key: string, now = Date.now()): Promise<RateLimitResult> {
    if (upstashLimiter) {
      try {
        const res = await upstashLimiter.limit(key);
        if (!res.success) {
          return {
            allowed: false,
            retryAfterSec: Math.max(1, Math.ceil((res.reset - Date.now()) / 1000)),
          };
        }
        return { allowed: true, retryAfterSec: 0 };
      } catch (error) {
        console.error("Upstash rate limit error, fallback ke in-memory:", error);
      }
    }

    return checkInMemory(key, now);
  };
}
