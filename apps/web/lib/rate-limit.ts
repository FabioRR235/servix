type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();
const MAX_LOCAL_BUCKETS = 5_000;

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

function pruneLocalBuckets(now: number) {
  if (buckets.size < MAX_LOCAL_BUCKETS) return;
  for (const [k, v] of buckets) {
    if (v.resetAt <= now) {
      buckets.delete(k);
    }
  }
  if (buckets.size >= MAX_LOCAL_BUCKETS) {
    buckets.clear();
  }
}

function checkLocalRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  pruneLocalBuckets(now);

  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: 0,
    };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - current.count),
    retryAfterSeconds: 0,
  };
}

/**
 * Shared fixed-window rate limiter backed by Upstash Redis REST API when configured,
 * with bounded in-memory fallback for local development/tests.
 */
export async function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  const redisUrl = process.env.RATE_LIMIT_REDIS_URL?.replace(/\/+$/, "");
  const redisToken = process.env.RATE_LIMIT_REDIS_TOKEN;

  if (!redisUrl || !redisToken) {
    return checkLocalRateLimit(key, limit, windowMs);
  }

  try {
    const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
    const redisKey = `rl:${key}`;

    const pipelineRes = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSeconds, "NX"],
        ["TTL", redisKey],
      ]),
    });

    if (!pipelineRes.ok) {
      return checkLocalRateLimit(key, limit, windowMs);
    }

    const results = (await pipelineRes.json()) as Array<{ result?: number }>;
    const count = Number(results[0]?.result ?? 1);
    const ttl = Math.max(1, Number(results[2]?.result ?? windowSeconds));

    if (count > limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: ttl,
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: 0,
    };
  } catch {
    return checkLocalRateLimit(key, limit, windowMs);
  }
}

export function getClientIp(req: Request): string {
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0]?.trim() || "unknown";
  }
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) {
    return cfIp.trim();
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return "unknown";
}
