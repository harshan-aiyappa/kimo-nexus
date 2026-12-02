# ADR 0002: Shared Ask AI budget in Upstash, with in-memory fallback

- **Status:** Accepted, 2026-12-02
- **Supersedes:** the per-instance limiter in `src/lib/assistant/ratelimit.ts` (in-memory only)

## Context

Ask AI calls only `:free` OpenRouter models, so it can never run up a bill. It can still run
out: the free tier allows 50 requests a day **per account**, shared by every visitor. The old
limiter kept its counters in module memory, per serverless instance, reset on every cold start.
One visitor whose requests landed on fresh or parallel instances could spend the whole day's
quota; every other visitor then got local answers until UTC midnight. The per-visitor burst
limit had the same gap.

## Decision

Keep one limiter algorithm and give it two counter stores:

- **Upstash Redis** (REST, no SDK, 400 ms timeout) when `UPSTASH_REDIS_REST_*` or
  `KV_REST_API_*` is set. Counters are fixed-window `INCR` + `EXPIRE NX` keys: a per-visitor
  window (5 per 100 s) and a UTC-day budget (80% of the provider cap).
- **Memory** when Redis isn't configured, and per call whenever Redis errors or times out
  (logged once). The models are $0, so failing open to memory risks a degraded day, never a bill.

IPs are SHA-256 hashed before they become keys; no raw IP is stored.

## Consequences

- **Better:** the daily budget and the burst limit hold across instances, so one visitor can't
  take Ask AI down for everyone. The "remaining" count is real. The same store will carry a
  monthly dollar cap if a paid tier is ever added.
- **Worse:** about two Redis round trips (~10–40 ms) before the first token on LLM-bound
  requests; a new external dependency (free tier: 500k commands/month, ~3 per question).
- **Rejected alternatives:** `@upstash/ratelimit` (a sliding window is more precise, but it's
  two dependencies for a 5-per-100-s limit); Vercel KV directly (same Upstash underneath);
  failing closed on Redis errors (would turn a Redis outage into an Ask outage).
- **Tests:** `tests/ratelimit.test.mjs` covers burst, shared budget, refunds, UTC rollover,
  cross-instance sharing, Redis failure and IP hashing (`npm test`).
