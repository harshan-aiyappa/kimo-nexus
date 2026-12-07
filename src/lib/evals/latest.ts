import bundled from "@/data/evals/latest.json";
import type { EvalRun } from "./score";

// The weekly CI run (.github/workflows/evals.yml) publishes its result to the eval-results branch.
// Pages that call this set `export const revalidate = 21600` (a route segment option must be a
// literal in the page file); the fetch is cached for the same 6 hours. If the branch is missing
// or unreachable, the run bundled with the site is used.
const LATEST_URL = "https://raw.githubusercontent.com/harshan-aiyappa/kimo-nexus/eval-results/latest.json";
export const EVAL_REVALIDATE = 21600;

export async function loadLatestRun(): Promise<{ run: EvalRun; source: "ci" | "bundled" }> {
  try {
    const res = await fetch(LATEST_URL, { next: { revalidate: EVAL_REVALIDATE } });
    if (res.ok) {
      const run = (await res.json()) as EvalRun;
      if (run?.summary && Array.isArray(run.results)) return { run, source: "ci" };
    }
  } catch {
    /* fall through to the bundled run */
  }
  return { run: bundled as EvalRun, source: "bundled" };
}

/** The four numbers the home page shows; serialisable, so it can cross into client components. */
export type EvalSnapshot = { passed: number; total: number; passRate: number; date: string };

export async function loadEvalSnapshot(): Promise<EvalSnapshot> {
  const { run } = await loadLatestRun();
  const date = new Date(run.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return { passed: run.summary.passed, total: run.summary.total, passRate: run.summary.passRate, date };
}
