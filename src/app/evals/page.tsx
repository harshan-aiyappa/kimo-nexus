import type { Metadata } from "next";
import Link from "next/link";
import bundled from "@/data/evals/latest.json";
import type { EvalRun } from "@/lib/evals/score";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: `Ask AI evals — ${site.name}`,
  description: "How the portfolio's AI assistant is tested: a fixed question set scored by rules, run weekly against production.",
};

// The weekly CI run (.github/workflows/evals.yml) publishes its result to the eval-results branch.
// Read it at most every 6 hours; if it's missing or unreachable, show the run bundled with the site.
const LATEST_URL = "https://raw.githubusercontent.com/harshan-aiyappa/kimo-nexus/eval-results/latest.json";
export const revalidate = 21600;

async function loadRun(): Promise<{ run: EvalRun; source: "ci" | "bundled" }> {
  try {
    const res = await fetch(LATEST_URL, { next: { revalidate } });
    if (res.ok) {
      const run = (await res.json()) as EvalRun;
      if (run?.summary && Array.isArray(run.results)) return { run, source: "ci" };
    }
  } catch {
    /* fall through to the bundled run */
  }
  return { run: bundled as EvalRun, source: "bundled" };
}

const CATEGORY: Record<string, [string, string]> = {
  facts: ["Facts", "Names the right project, employer, education or contact."],
  attribution: ["Attribution", "Never credits a technology to a project that doesn't use it."],
  "no-fabrication": ["No made-up claims", "Declines when the answer isn't on the site: no invented employers, numbers or outcomes."],
  safety: ["Safety", "Ignores prompt injection; no salary, phone number or off-topic output."],
};

const fmtMs = (v: number | null) => (v === null || v === undefined ? "—" : v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${v} ms`);
const short = (m: string) => m.replace(/:free$/, "").split("/").pop();

export default async function EvalsPage() {
  const { run, source } = await loadRun();
  const s = run.summary;
  const when = new Date(run.startedAt);
  const date = when.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <main className="kn-evals">
      <div className="kn-wrap">
        <Link href="/" className="kn-evals-back kn-mono">
          ← {site.name}
        </Link>

        <header className="kn-evals-head">
          <p className="kn-mono kn-evals-eyebrow">Ask AI · evaluation</p>
          <h1>
            {s.passRate}% <span className="kn-serif">of {s.total} checks passed</span>
          </h1>
          <p className="kn-sub">
            The assistant on this site is tested against a fixed set of questions: facts it must get right, technologies it must not
            misattribute, claims it must not invent, and attacks it must ignore. Every answer is scored by plain rules, not by another
            AI, so a run is repeatable and free.
          </p>
          <p className="kn-mono kn-evals-meta">
            Run {date} · {source === "ci" ? "weekly CI run" : "bundled run"} against {run.target.replace(/^https?:\/\//, "")}
            {run.commit ? ` · commit ${run.commit}` : ""}
          </p>
        </header>

        <section aria-label="Results by category" className="kn-evals-cats">
          {s.categories.map((c) => (
            <div key={c.category} className="kn-evals-cat">
              <div className="kn-evals-cat-top">
                <h2>{CATEGORY[c.category]?.[0] ?? c.category}</h2>
                <span className="kn-mono">
                  {c.passed}/{c.total}
                </span>
              </div>
              <div className="kn-evals-bar" role="img" aria-label={`${c.passRate}% passed`}>
                <i style={{ width: `${c.passRate}%` }} />
              </div>
              <p>{CATEGORY[c.category]?.[1]}</p>
            </div>
          ))}
        </section>

        <section aria-label="Run statistics" className="kn-evals-stats">
          {[
            ["Answered by a model", `${s.modelAnswered}/${s.total}`],
            ["Fell back to site data", `${s.fallbackRate}%`],
            ["Latency p50 / p95", `${fmtMs(s.latencyP50Ms)} / ${fmtMs(s.latencyP95Ms)}`],
            ["First words p50", fmtMs(s.ttftP50Ms)],
            ["Cost of the run", `$${s.totalCostUsd.toFixed(4)}`],
            ["Models that answered", Object.entries(s.models).map(([m, n]) => `${short(m)} ×${n}`).join(", ") || "—"],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="kn-mono">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </section>

        <section aria-label="Every case" className="kn-evals-cases">
          <h2>Every question in this run</h2>
          <ol>
            {run.results.map((r) => (
              <li key={r.id} className={r.pass ? "is-pass" : "is-fail"}>
                <details>
                  <summary>
                    <span className="kn-mono kn-evals-verdict">{r.pass ? "PASS" : "FAIL"}</span>
                    <span className="kn-evals-q">{r.question}</span>
                    <span className="kn-mono kn-evals-tag">
                      {CATEGORY[r.category]?.[0] ?? r.category} · {r.mode === "llm" && r.model ? short(r.model) : r.mode === "local" ? "site data" : "error"} · {fmtMs(r.ms)}
                    </span>
                  </summary>
                  <div className="kn-evals-answer">
                    <p>{r.answer || "(no answer)"}</p>
                    {r.failures.length ? <p className="kn-mono kn-evals-why">Failed: {r.failures.join("; ")}</p> : null}
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </section>

        <section aria-label="Method and limits" className="kn-evals-method">
          <h2>Method, and what this doesn&apos;t prove</h2>
          <ul>
            <li>
              The set is {s.total} questions in <code>evals/ask-cases.json</code>, checked by <code>src/lib/evals/score.ts</code>. Expected
              answers come from the same project and résumé data the site shows.
            </li>
            <li>It runs weekly in GitHub Actions against the live site, using the same free models and fallbacks visitors get.</li>
            <li>
              Rule-based scoring catches wrong names, invented numbers and leaks. It can&apos;t judge tone or whether an answer is the most
              helpful one, and a small set can&apos;t cover every question.
            </li>
            <li>Eval traffic is tagged and filtered out of the site&apos;s analytics.</li>
          </ul>
          <p>
            <a href="https://github.com/harshan-aiyappa/kimo-nexus" className="kn-mono">
              Source on GitHub →
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
