"use client";

import { useMemo, useState } from "react";
import posthog from "posthog-js";
import { matchJD, type MatchResult } from "@/lib/match/match";
import { site } from "@/lib/content";

const SAMPLE = `Senior AI Engineer

We're hiring an engineer with 5+ years of experience to build LLM features end to end.
You'll design RAG pipelines and AI agents (LangGraph or similar), ship Python/FastAPI services
and React/Next.js frontends, and run event-driven systems on Kafka and PostgreSQL.
Experience with Docker, Kubernetes and AWS is expected; PyTorch fine-tuning and Terraform are a plus.
You'll mentor engineers and own system design for real-time voice features (ASR/TTS, WebRTC).`;

export function JdMatch() {
  const [jd, setJd] = useState("");
  const [result, setResult] = useState<MatchResult | null>(null);
  const words = useMemo(() => (jd.trim() ? jd.trim().split(/\s+/).length : 0), [jd]);

  const run = (text: string) => {
    const r = matchJD(text);
    setResult(r);
    // Only counts and the score leave the browser, never the job description itself.
    if (posthog.__loaded) {
      posthog.capture("jd_match_run", {
        score: r.score,
        terms_found: r.termsFound,
        matched_strong: r.matched.filter((m) => m.strength === "strong").length,
        matched_listed: r.matched.filter((m) => m.strength === "listed").length,
        gaps: r.gaps.length,
        years_required: r.years.required,
        used_sample: text === SAMPLE,
      });
    }
  };

  const strong = result?.matched.filter((m) => m.strength === "strong") ?? [];
  const listed = result?.matched.filter((m) => m.strength === "listed") ?? [];
  const mailto = result
    ? `mailto:${site.email}?subject=${encodeURIComponent(`Role match (${result.score}%) from your portfolio`)}&body=${encodeURIComponent("Hi Harshan,\n\nI ran our job description through JD Match on your site and would like to talk.\n\n")}`
    : `mailto:${site.email}`;

  return (
    <div className="kn-match">
      <form
        className="kn-match-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (jd.trim()) run(jd);
        }}
      >
        <label htmlFor="jd" className="kn-mono">
          Job description
        </label>
        <textarea id="jd" value={jd} onChange={(e) => setJd(e.target.value)} rows={10} maxLength={20000} placeholder="Paste the role's description here…" />
        <div className="kn-match-actions">
          <button type="submit" className="kn-btn kn-btn--accent" disabled={!jd.trim()}>
            Check the match
          </button>
          <button
            type="button"
            className="kn-btn kn-btn--ghost"
            onClick={() => {
              setJd(SAMPLE);
              run(SAMPLE);
            }}
          >
            Try a sample
          </button>
          <span className="kn-mono kn-match-count">{words ? `${words} words · stays in your browser` : "Stays in your browser"}</span>
        </div>
      </form>

      {result ? (
        <section className="kn-match-result" aria-live="polite">
          {result.termsFound === 0 ? (
            <p className="kn-sub">No technologies or skills I recognise in that text. Try pasting the requirements section.</p>
          ) : (
            <>
              <div className="kn-match-score">
                <p className="kn-match-big">
                  {result.score}%<span className="kn-serif"> evidence coverage</span>
                </p>
                <p className="kn-sub">
                  Of the {result.termsFound} skills this role names, {strong.length} have project or role evidence on this site
                  {listed.length ? `, ${listed.length} are listed skills without a project to show` : ""}
                  {result.gaps.length ? `, and ${result.gaps.length} aren't on the site at all` : ""}.
                  {result.years.required !== null
                    ? ` The role asks for ${result.years.required}+ years; he has ${result.years.have}${result.years.meets ? "" : ", so that's short"}.`
                    : ""}
                </p>
              </div>

              {strong.length ? (
                <div className="kn-match-group">
                  <h2>Shown in his work</h2>
                  <ul>
                    {strong.map((m) => (
                      <li key={m.term}>
                        <b>{m.term}</b>
                        <span>
                          {m.evidence
                            .filter((e) => e.kind !== "skill")
                            .slice(0, 4)
                            .map((e, i) => (
                              <span key={e.label}>
                                {i ? " · " : ""}
                                {e.href ? <a href={e.href} target="_blank" rel="noopener noreferrer">{e.label}</a> : e.label}
                              </span>
                            ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {listed.length ? (
                <div className="kn-match-group">
                  <h2>Listed as a skill, no project to show</h2>
                  <p className="kn-match-terms">{listed.map((m) => m.term).join(" · ")}</p>
                </div>
              ) : null}

              {result.gaps.length ? (
                <div className="kn-match-group">
                  <h2>Not on this site</h2>
                  <p className="kn-match-terms">{result.gaps.map((g) => g.term).join(" · ")}</p>
                  <p className="kn-match-note">Not on the site doesn&apos;t always mean no experience. Ask him directly.</p>
                </div>
              ) : null}

              <a href={mailto} className="kn-btn kn-btn--accent">
                Talk to Harshan about this role
              </a>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
