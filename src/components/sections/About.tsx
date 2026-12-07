"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight, GraduationCap, Radio } from "lucide-react";
import type { EvalSnapshot } from "@/lib/evals/latest";
import { about, experience, site } from "@/lib/content";
import { projects } from "@/lib/work";
import { Reveal } from "../ui/Reveal";
import { SectionHead } from "../ui/SectionHead";
import { NumberTicker } from "../ui/NumberTicker";
import { Waveform } from "../ui/Waveform";
import { useLocalTime } from "../ui/useLocalTime";

const current = experience.items.find((e) => e.current);
const masters = experience.items.find((e) => e.role.startsWith("MCA"));

// The hero already shows years / apps / mentored; the bento counts what the site itself holds,
// plus one number a visitor can check: the assistant's latest eval run (replaced "tools in the
// stack", a count that proved nothing).
const bentoStats = [
  { value: projects.filter((p) => p.action === "repo").length, label: "Open-source repos" },
  { value: projects.length, label: "Projects in the archive" },
];

/** About as a bento: statement · now · stats · local time · résumé · education. No photo here:
 *  the face shows once per screen size, in the hero (card on desktop, avatar on phones). */
export function About({ evals }: { evals: EvalSnapshot }) {
  const time = useLocalTime(site.timeZone);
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

        {bentoStats.map((s) => (
          <Reveal key={s.label} className="kn-tile kn-tile--stat">
            <div className="kn-stat-n">
              <NumberTicker value={s.value} />
            </div>
            <div className="kn-stat-l">{s.label}</div>
          </Reveal>
        ))}

        <Reveal className="kn-tile kn-tile--stat kn-tile--eval">
          <Link href="/evals" className="kn-eval-link">
            <span className="kn-stat-n">
              <NumberTicker value={Math.round(evals.passRate)} />
              <span className="kn-accent">%</span>
            </span>
            <span className="kn-stat-l">Ask AI eval checks passed</span>
            <span className="kn-eval-meta">
              {evals.passed}/{evals.total} · weekly run, {evals.date}
              <ArrowUpRight size={14} strokeWidth={1.8} aria-hidden="true" />
            </span>
          </Link>
        </Reveal>

        <Reveal className="kn-tile kn-tile--clock">
          <div className="kn-tile-label">
            <span className="kn-avail-dot" aria-hidden="true" />
            <span className="kn-label">Local time · {site.city}</span>
          </div>
          <div className="kn-clock" suppressHydrationWarning>
            {time ?? "--:--"}
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13.5, margin: "10px 0 0" }}>{site.location}</p>
        </Reveal>

        <Reveal className="kn-tile kn-tile--edu">
          <div className="kn-tile-label">
            <GraduationCap size={16} strokeWidth={1.8} style={{ color: "var(--accent)" }} aria-hidden="true" />
            <span className="kn-label">Education</span>
          </div>
          <h3 style={{ fontSize: 22 }}>{masters?.role}</h3>
          <p style={{ color: "var(--muted)", fontSize: 13.5, margin: "6px 0 0" }}>
            {masters?.org} · {masters?.period}
          </p>
        </Reveal>

        <Reveal className="kn-tile kn-tile--cv" style={{ padding: 0 }}>
          <a href={site.resume} download data-cursor="Download" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 22, height: "100%", padding: "clamp(22px,2.4vw,32px)", color: "inherit" }}>
            <span className="kn-label">PDF · Résumé</span>
            <span style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
              <h3>Download résumé</h3>
              <ArrowDown size={30} strokeWidth={1.6} aria-hidden="true" />
            </span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}
