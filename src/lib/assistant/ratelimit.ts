// Abuse control for a public AI endpoint, sized for a free tier. See docs/decisions/0002.
//
// Two limits:
//   1. Per visitor: a burst of IP_BURST questions per IP_WINDOW_SEC window.
//   2. Per day: a share of OpenRouter's free-tier quota (50 requests/day, account-wide).
//
// The counters live in Upstash Redis when it's configured, so every serverless instance sees
// the same numbers. Without that, one visitor spread across cold starts or parallel instances
// can drain the account's daily quota, and every other visitor gets local answers for the rest
// of the day. Without Upstash (local dev), or when Redis is slow or down, the same limits apply
// per instance in memory. Only ":free" models are ever called, so failing open to memory risks
// a degraded day, never a bill.

import { createHash } from "node:crypto";

/** OpenRouter free tier: 50 requests/day with no credit held, 20 requests/min. */
const PROVIDER_DAILY_CAP = Number(process.env.OPENROUTER_DAILY_CAP ?? 50);
/** Leave headroom so the quota is never fully drained by this one endpoint. */
export const DAILY_BUDGET = Math.max(1, Math.floor(PROVIDER_DAILY_CAP * 0.8));

export const IP_BURST = 5; // questions a single visitor may fire per window
export const IP_WINDOW_SEC = 100; // ≈ the old token bucket: 5 back-to-back, then one per 20 s

/** The three counter operations the limiter needs. Redis and memory both implement them. */
export interface CounterStore {
  /** Increment, setting the TTL only when the key is new. Returns the new value. */
  incr(key: string, ttlSec: number): Promise<number>;
  /** Decrement, also setting the TTL if the key is new (a refund just after midnight). */
  decr(key: string, ttlSec: number): Promise<number>;
}

/** Per-instance fallback. Same semantics as Redis INCR + EXPIRE NX. */
export class MemoryStore implements CounterStore {
  private readonly counts = new Map<string, { n: number; expiresAt: number }>();
  private readonly clock: () => number;
  constructor(clock: () => number = Date.now) {
    this.clock = clock;
  }

  private live(key: string) {
    const e = this.counts.get(key);
    if (e && e.expiresAt <= this.clock()) {
      this.counts.delete(key);
      return undefined;
    }
    return e;
  }

  async incr(key: string, ttlSec: number) {
    if (this.counts.size > 2000) this.sweep();
    const e = this.live(key) ?? { n: 0, expiresAt: this.clock() + ttlSec * 1000 };
    e.n += 1;
    this.counts.set(key, e);
    return e.n;
  }

  async decr(key: string, ttlSec: number) {
    const e = this.live(key) ?? { n: 0, expiresAt: this.clock() + ttlSec * 1000 };
    e.n -= 1;
    this.counts.set(key, e);
    return e.n;
  }

  /** Keeps the map bounded on a long-lived warm instance. */
  private sweep() {
    const now = this.clock();
    for (const [k, e] of this.counts) if (e.expiresAt <= now) this.counts.delete(k);
  }
}

/** Upstash over its REST API: no SDK, one round trip per call, hard timeout. */
export class UpstashStore implements CounterStore {
  private readonly url: string;
  private readonly token: string;
  private readonly timeoutMs: number;
  constructor(url: string, token: string, timeoutMs = 400) {
    this.url = url.replace(/\/+$/, "");
    this.token = token;
    this.timeoutMs = timeoutMs;
  }

  private async pipeline(commands: (string | number)[][]): Promise<unknown[]> {
    const res = await fetch(`${this.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(this.timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const out = (await res.json()) as { result?: unknown; error?: string }[];
    const failed = out.find((r) => r.error);
    if (failed) throw new Error(`Upstash: ${failed.error}`);
    return out.map((r) => r.result);
  }

  async incr(key: string, ttlSec: number) {
    const [n] = await this.pipeline([["INCR", key], ["EXPIRE", key, ttlSec, "NX"]]);
    return Number(n);
  }

  async decr(key: string, ttlSec: number) {
    const [n] = await this.pipeline([["DECR", key], ["EXPIRE", key, ttlSec, "NX"]]);
    return Number(n);
  }
}

/**
 * Tries the primary store; on any error (timeout, auth, outage) uses the fallback for that call.
 * Logs the first failure only, so an outage doesn't flood the logs.
 */
export class FailoverStore implements CounterStore {
  private warned = false;
  private readonly primary: CounterStore;
  private readonly fallback: CounterStore;
  constructor(primary: CounterStore, fallback: CounterStore) {
    this.primary = primary;
    this.fallback = fallback;
  }

  private async run<T>(op: (s: CounterStore) => Promise<T>): Promise<T> {
    try {
      return await op(this.primary);
    } catch (err) {
      if (!this.warned) {
        this.warned = true;
        console.error("[ratelimit] Redis unavailable, limiting per instance:", err instanceof Error ? err.message : err);
      }
      return op(this.fallback);
    }
  }

  incr(key: string, ttlSec: number) {
    return this.run((s) => s.incr(key, ttlSec));
  }
  decr(key: string, ttlSec: number) {
    return this.run((s) => s.decr(key, ttlSec));
  }
}

/** Upstash via the Vercel Marketplace sets KV_REST_API_*; a direct Upstash setup uses UPSTASH_REDIS_REST_*. */
function defaultStore(): CounterStore {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)?.trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)?.trim();
  const memory = new MemoryStore();
  return url && token ? new FailoverStore(new UpstashStore(url, token), memory) : memory;
}

/** UTC day key; OpenRouter's daily free quota resets at UTC midnight. */
const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);

/** The IP is hashed before it's used as a key, so no raw IP is ever stored. */
const ipKey = (ip: string) => createHash("sha256").update(`askfolio:${ip}`).digest("hex").slice(0, 16);

export type Verdict =
  | { ok: true; remaining: number }
  /** Slow down, same visitor. */
  | { ok: false; reason: "throttled"; retryAfterSec: number }
  /** Day's free-tier budget spent — caller should serve local mode. */
  | { ok: false; reason: "budget"; remaining: 0 };

export function createLimiter(store: CounterStore = defaultStore(), budget = DAILY_BUDGET) {
  let lastRemaining = budget;
  const dailyKey = (now: number) => `ask:day:${dayKey(now)}`;
  const DAY_TTL = 2 * 86_400;

  return {
    /**
     * Reserves one provider request. Call once per LLM-bound request, and release it
     * with `refund()` if the provider never actually ran.
     */
    async take(ip: string, now = Date.now()): Promise<Verdict> {
      const window = Math.floor(now / 1000 / IP_WINDOW_SEC);
      const used = await store.incr(`ask:ip:${ipKey(ip)}:${window}`, IP_WINDOW_SEC);
      if (used > IP_BURST) {
        const retryAfterSec = Math.max(1, Math.ceil((window + 1) * IP_WINDOW_SEC - now / 1000));
        return { ok: false, reason: "throttled", retryAfterSec };
      }

      const spent = await store.incr(dailyKey(now), DAY_TTL);
      if (spent > budget) {
        await store.decr(dailyKey(now), DAY_TTL); // keep the count honest; refunds must not dip below the cap
        lastRemaining = 0;
        return { ok: false, reason: "budget", remaining: 0 };
      }
      lastRemaining = budget - spent;
      return { ok: true, remaining: lastRemaining };
    },

    /** Hand back a reservation the provider never consumed (connection refused, rejected). */
    async refund(now = Date.now()) {
      const n = await store.decr(dailyKey(now), DAY_TTL);
      lastRemaining = Math.max(0, budget - Math.max(0, n));
    },

    /** Last known remaining budget. A display hint for local-mode answers; costs no round trip. */
    remainingToday() {
      return lastRemaining;
    },
  };
}

const limiter = createLimiter();
export const take = limiter.take;
export const refund = limiter.refund;
export const remainingToday = limiter.remainingToday;

/** Best-effort client IP behind Vercel's proxy. Only ever used, hashed, as a rate-limit key. */
export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
