"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { EvalSnapshot } from "@/lib/evals/latest";
import { about } from "@/lib/content";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";
import { NumberTicker } from "../ui/NumberTicker";

/** About: the statement, then the eval proof strip. No photo here: the face shows once per
 *  screen size, in the hero (card on desktop, avatar on phones). No "Now" tile either: the
 *  hero's NOW card and Experience row 1 already say it (persona review, round 3). */
export function About({ evals }: { evals: EvalSnapshot }) {
  const [lead, ...rest] = about.paragraphs;

  return (
    <section id="about" className="kn-sec kn-wrap" aria-labelledby="about-title">
      <SectionHead id="about" label={about.eyebrow} lines={about.headline} />

      <div className="kn-bento">
        <Reveal className="kn-tile kn-tile--statement">
          <p className="kn-big">{lead.split(". ")[0]}.</p>
          <div className="kn-statement-body">
            <p>{lead.split(". ").slice(1).join(". ")}</p>
            {rest.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
          </div>
        </Reveal>


        {/* One number a visitor can check, full width. The counts, clock, education and résumé
            tiles went: each repeated the hero, the timeline or the nav (persona review, 2026-12-07). */}
        <Reveal className="kn-tile kn-tile--stat kn-tile--eval">
          <Link href="/evals" className="kn-eval-link">
            <span className="kn-stat-n">
              <NumberTicker value={Math.round(evals.passRate)} />
              <span className="kn-accent">%</span>
            </span>
            <span className="kn-eval-text">
              <span className="kn-stat-l">Ask AI eval checks passed</span>
              <span className="kn-eval-sub">The assistant on this site, scored by rules on a fixed question set every week. Every answer is public.</span>
            </span>
            <span className="kn-eval-meta">
              {evals.passed}/{evals.total} · weekly run, {evals.date}
              <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
