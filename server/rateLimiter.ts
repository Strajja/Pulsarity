export interface RateLimitConfig {
  maxPerMinute: number;
  maxPerDay: number;
  minuteWindowMs?: number;
  dayWindowMs?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limitMinute: number;
  remainingMinute: number;
  limitDay: number;
  remainingDay: number;
  retryAfterSeconds: number;
  limitReason?: 'minute' | 'day';
}

/**
 * Storage-agnostic rate limiter contract so single-instance in-memory
 * limiting can be swapped for Redis / Upstash without touching routes.
 */
export interface RateLimiter {
  consume(key: string, now?: number): Promise<RateLimitResult>;
}

const DEFAULT_MINUTE_WINDOW_MS = 60_000;
const DEFAULT_DAY_WINDOW_MS = 86_400_000;

export class InMemorySlidingWindowRateLimiter implements RateLimiter {
  private readonly maxPerMinute: number;
  private readonly maxPerDay: number;
  private readonly minuteWindowMs: number;
  private readonly dayWindowMs: number;
  private readonly buckets = new Map<string, number[]>();
  private lastPruneAt = 0;

  constructor(config: RateLimitConfig) {
    this.maxPerMinute = Math.max(1, Math.floor(config.maxPerMinute));
    this.maxPerDay = Math.max(this.maxPerMinute, Math.floor(config.maxPerDay));
    this.minuteWindowMs = config.minuteWindowMs ?? DEFAULT_MINUTE_WINDOW_MS;
    this.dayWindowMs = config.dayWindowMs ?? DEFAULT_DAY_WINDOW_MS;
  }

  private pruneStaleEntries(now: number): void {
    // Periodically clear expired IPs to keep memory bounded in long-lived processes.
    if (now - this.lastPruneAt < this.minuteWindowMs) return;
    this.lastPruneAt = now;
    const dayCutoff = now - this.dayWindowMs;
    for (const [key, timestamps] of this.buckets.entries()) {
      const kept = timestamps.filter((t) => t > dayCutoff);
      if (kept.length === 0) {
        this.buckets.delete(key);
      } else if (kept.length !== timestamps.length) {
        this.buckets.set(key, kept);
      }
    }
  }

  async consume(key: string, now = Date.now()): Promise<RateLimitResult> {
    this.pruneStaleEntries(now);
    const normalizedKey = key || 'unknown';
    const dayCutoff = now - this.dayWindowMs;
    const minuteCutoff = now - this.minuteWindowMs;

    const existing = (this.buckets.get(normalizedKey) ?? []).filter((t) => t > dayCutoff);
    const minuteHits = existing.filter((t) => t > minuteCutoff);

    if (minuteHits.length >= this.maxPerMinute) {
      const oldestMinute = minuteHits[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestMinute + this.minuteWindowMs - now) / 1000));
      this.buckets.set(normalizedKey, existing);
      return {
        allowed: false,
        limitMinute: this.maxPerMinute,
        remainingMinute: 0,
        limitDay: this.maxPerDay,
        remainingDay: Math.max(0, this.maxPerDay - existing.length),
        retryAfterSeconds,
        limitReason: 'minute',
      };
    }

    if (existing.length >= this.maxPerDay) {
      const oldestDay = existing[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestDay + this.dayWindowMs - now) / 1000));
      this.buckets.set(normalizedKey, existing);
      return {
        allowed: false,
        limitMinute: this.maxPerMinute,
        remainingMinute: Math.max(0, this.maxPerMinute - minuteHits.length),
        limitDay: this.maxPerDay,
        remainingDay: 0,
        retryAfterSeconds,
        limitReason: 'day',
      };
    }

    existing.push(now);
    this.buckets.set(normalizedKey, existing);
    const newMinuteCount = minuteHits.length + 1;

    return {
      allowed: true,
      limitMinute: this.maxPerMinute,
      remainingMinute: Math.max(0, this.maxPerMinute - newMinuteCount),
      limitDay: this.maxPerDay,
      remainingDay: Math.max(0, this.maxPerDay - existing.length),
      retryAfterSeconds: 0,
    };
  }
}

export function createDefaultRateLimiter(env: NodeJS.ProcessEnv = process.env): RateLimiter {
  const perMinute = Number(env.AI_RATE_LIMIT_PER_MINUTE || 20);
  const perDay = Number(env.AI_RATE_LIMIT_PER_DAY || 100);
  return new InMemorySlidingWindowRateLimiter({
    maxPerMinute: Number.isFinite(perMinute) && perMinute > 0 ? perMinute : 20,
    maxPerDay: Number.isFinite(perDay) && perDay > 0 ? perDay : 100,
  });
}
