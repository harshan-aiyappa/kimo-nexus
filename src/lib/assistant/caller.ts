/**
 * Who called /api/ask. Server-side events never pass through posthog-js's bot filter, so this
 * label is what lets PostHog insights keep real visitors apart from everything else.
 *
 *   site      — the page, with the PostHog browser SDK loaded (a visitor, or a bot posing as one)
 *   api       — no browser SDK id: a script or crawler calling the endpoint, or a page where
 *               PostHog didn't load
 *   eval      — the scheduled eval run (scripts/eval-ask.mjs sends aiSessionId "eval-<runId>")
 *   opted_out — a browser that opted out of PostHog (the owner's own devices, via ?me=1)
 *
 * Every value is client-claimed. That's fine for analytics: a caller that lies can only hide
 * itself from the counts, never get more access.
 */
export type Caller = "site" | "api" | "eval" | "opted_out";

export function callerOf(req: { aiSessionId: string | null; posthogDistinctId: string | null; analyticsOptOut: boolean }): Caller {
  if (req.aiSessionId?.startsWith("eval-")) return "eval";
  if (req.analyticsOptOut) return "opted_out";
  return req.posthogDistinctId ? "site" : "api";
}
