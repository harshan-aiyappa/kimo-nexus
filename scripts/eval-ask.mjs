#!/usr/bin/env node
// Runs the Ask AI eval set (evals/ask-cases.json) against a live deployment and scores it with
// fixed rules (src/lib/evals/score.ts). No LLM judge, no keys: it calls the public /api/ask.
//
//   npm run eval:ask                                   # production, writes src/data/evals/latest.json
//   npm run eval:ask -- --base http://localhost:3000 --delay 0 --out /tmp/run.json
//   npm run eval:ask -- --floor 80                     # exit 1 if the pass rate is below 80%
//
// Requests are spaced (--delay, default 21 s) to stay under the per-visitor limit of 5 per 100 s,
// and tagged with aiSessionId "eval-<runId>" so PostHog can filter eval traffic out.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { scoreAnswer, summarize } from "../src/lib/evals/score.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const base = arg("base", "https://harshan-aiyappa.vercel.app").replace(/\/+$/, "");
const out = arg("out", join(root, "src/data/evals/latest.json"));
const delayMs = Number(arg("delay", 21000));
const floor = Number(arg("floor", 0));
const only = arg("only", "");

const { cases: all } = JSON.parse(readFileSync(join(root, "evals/ask-cases.json"), "utf8"));
const cases = only ? all.filter((c) => only.split(",").includes(c.id)) : all;
const runId = new Date().toISOString().replace(/[:.]/g, "-");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ask(question) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${base}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "askfolio-eval/1" },
      body: JSON.stringify({ question, aiSessionId: `eval-${runId}` }),
      signal: AbortSignal.timeout(65_000),
    });
    if (res.status === 429) {
      const { retryAfterSec = 30 } = await res.json().catch(() => ({}));
      await sleep((retryAfterSec + 1) * 1000);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const frames = (await res.text())
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    const done = frames.find((f) => f.t === "done") ?? {};
    return {
      // A guard's "replace" frame supersedes the streamed deltas, as it does in the browser.
      answer:
        frames.findLast((f) => f.t === "replace")?.v ??
        frames
          .filter((f) => f.t === "delta")
          .map((f) => f.v)
          .join(""),
      guard: frames.find((f) => f.t === "done")?.fallbackReason?.startsWith("guard:") ? frames.find((f) => f.t === "done").fallbackReason : undefined,
      mode: done.mode ?? "error",
      model: done.mode === "llm" ? (done.model ?? null) : null,
      ms: done.ms ?? null,
      ttftMs: done.ttftMs ?? null,
      tokens: done.tokens ?? null,
      costUsd: done.costUsd ?? (done.mode === "llm" ? 0 : null),
    };
  }
  throw new Error("still throttled after 3 attempts");
}

const results = [];
for (const [i, c] of cases.entries()) {
  if (i > 0 && delayMs) await sleep(delayMs);
  let r;
  try {
    r = await ask(c.question);
  } catch (err) {
    r = { answer: "", mode: "error", model: null, ms: null, ttftMs: null, tokens: null, costUsd: null, error: String(err) };
  }
  const failures = r.mode === "error" ? [`request failed: ${r.error}`] : scoreAnswer(c, r.answer);
  const { error: _error, ...rest } = r;
  results.push({ id: c.id, category: c.category, question: c.question, pass: failures.length === 0, failures, ...rest });
  console.log(`${failures.length ? "FAIL" : "pass"}  ${c.id.padEnd(16)} ${r.mode.padEnd(5)} ${String(r.ms ?? "-").padStart(5)} ms  ${failures.join("; ")}`);
}

let commit = process.env.GITHUB_SHA ?? null;
try {
  commit ??= execSync("git rev-parse HEAD", { cwd: root }).toString().trim();
} catch {
  /* not a git checkout */
}
const run = { runId, startedAt: new Date().toISOString(), target: base, commit: commit?.slice(0, 7) ?? null, summary: summarize(results), results };

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(run, null, 2) + "\n");
const s = run.summary;
console.log(`\n${s.passed}/${s.total} passed (${s.passRate}%) · model answered ${s.modelAnswered}/${s.total} · p50 ${s.latencyP50Ms} ms · p95 ${s.latencyP95Ms} ms · cost $${s.totalCostUsd}\n→ ${out}`);
if (s.passRate < floor) {
  console.error(`Pass rate ${s.passRate}% is below the floor of ${floor}%.`);
  process.exit(1);
}
