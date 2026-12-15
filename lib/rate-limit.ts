interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const memoryFallbackStore = new Map<string, RateLimitRecord>();

function checkMemoryRateLimit(
  identifier: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetTime: number } {
  const now = Date.now();
  const record = memoryFallbackStore.get(identifier);

  if (!record || now > record.resetTime) {
    const newRecord: RateLimitRecord = {
      count: 1,
      resetTime: now + windowMs,
    };
    memoryFallbackStore.set(identifier, newRecord);
    return {
      allowed: true,
      remaining: maxAttempts - 1,
      resetTime: newRecord.resetTime,
    };
  }

  if (record.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
    };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: maxAttempts - record.count,
    resetTime: record.resetTime,
  };
}

/**
 * Shared PostgreSQL-backed rate limiter across instances/restarts.
 * Falls back to in-memory storage only in non-production when DB is unavailable.
 */
export async function checkRateLimit(
  identifier: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000
): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
  const now = new Date();
  const nextReset = new Date(now.getTime() + windowMs);

  try {
    const { db } = await import("@/db");
    const { rateLimits } = await import("@/db/schema");
    const { sql } = await import("drizzle-orm");

    const nowIso = now.toISOString();
    const nextResetIso = nextReset.toISOString();

    const [row] = await db
      .insert(rateLimits)
      .values({
        key: identifier,
        count: 1,
        resetAt: nextReset,
      })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: {
          count: sql`CASE WHEN ${rateLimits.resetAt} <= ${nowIso}::timestamp THEN 1 ELSE ${rateLimits.count} + 1 END`,
          resetAt: sql`CASE WHEN ${rateLimits.resetAt} <= ${nowIso}::timestamp THEN ${nextResetIso}::timestamp ELSE ${rateLimits.resetAt} END`,
        },
      })
      .returning({
        count: rateLimits.count,
        resetAt: rateLimits.resetAt,
      });

    const resetTime = row.resetAt.getTime();
    if (row.count > maxAttempts) {
      return { allowed: false, remaining: 0, resetTime };
    }
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - row.count),
      resetTime,
    };
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      console.error("Rate limit DB error:", error);
      // Fail closed on sensitive bursts if shared store fails in production
      return {
        allowed: false,
        remaining: 0,
        resetTime: now.getTime() + 60 * 1000,
      };
    }
    return checkMemoryRateLimit(identifier, maxAttempts, windowMs);
  }
}

/**
 * Extracts client IP from trusted platform proxy headers.
 * Never trusts the leftmost (client-spoofable) entry of X-Forwarded-For.
 */
export function getClientIp(headers: Headers): string {
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const vercelIp = headers.get("x-vercel-forwarded-for")?.trim();
  if (vercelIp) return vercelIp.split(",").pop()?.trim() || vercelIp;

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      // Take the rightmost proxy-appended IP, never the client-controlled first value
      return parts[parts.length - 1];
    }
  }

  return "127.0.0.1";
}
