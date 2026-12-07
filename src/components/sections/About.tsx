"use client";

import Link from "next/link";
import { ArrowUpRight, Radio } from "lucide-react";
import type { EvalSnapshot } from "@/lib/evals/latest";
import { about, experience } from "@/lib/content";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";
import { NumberTicker } from "../ui/NumberTicker";
import { Waveform } from "../ui/Waveform";

const current = experience.items.find((e) => e.current);

/** About as a bento: statement · now · the eval proof strip. No photo here: the face shows
 *  once per screen size, in the hero (card on desktop, avatar on phones). */
export function About({ evals }: { evals: EvalSnapshot }) {
  const [lead, ...rest] = about.paragraphs;

  return (
    <section id="about" className="kn-sec kn-wrap" aria-labelledby="about-title">
      <SectionHead id="about" label={about.eyebrow} lines={about.headline} />

      <div className="kn-bento">
        <Reveal className="kn-tile kn-tile--statement">
          <p className="kn-big">{lead.split(". ")[0]}.</p>
          <p>{lead.split(". ").slice(1).join(". ")}</p>
          {rest.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </Reveal>


        <Reveal className="kn-tile kn-tile--now">
          <div className="kn-tile-label">
            <Radio size={15} strokeWidth={1.8} style={{ color: "var(--accent)" }} aria-hidden="true" />
            <span className="kn-label">Now</span>
          </div>
          <h3 style={{ fontSize: "clamp(22px,2vw,28px)", lineHeight: 1.12 }}>{current?.role}</h3>
          <p style={{ color: "var(--accent)", fontSize: 14, margin: "6px 0 18px" }}>{current?.org}</p>
          <p style={{ color: "var(--ink-2)", fontSize: 14.5, margin: "0 0 24px" }}>{current?.desc}</p>
          {/* Pinned to the bottom edge so it lines up with the statement tile when Now spans two rows. */}
          <Waveform bars={28} style={{ height: 40, marginTop: "auto" }} />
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
