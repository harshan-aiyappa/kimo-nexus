"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";
import { skills } from "@/lib/content";
import { Marquee } from "../ui/Marquee";

/** Full-bleed stack ticker between the hero and About. */
export function Ticker() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="kn-ticker" role="region" aria-label="Technologies I work with" data-paused={paused}>
      {/* First in the DOM (the control comes before the moving content), drawn at the end of the
          row: the words fade out before reaching it instead of running underneath. */}
      <button type="button" className="kn-marquee-ctl kn-ticker-ctl" aria-pressed={paused} aria-label={paused ? "Play technology ticker" : "Pause technology ticker"} onClick={() => setPaused((p) => !p)}>
        {paused ? <Play size={13} strokeWidth={2} /> : <Pause size={13} strokeWidth={2} />}
      </button>
      <Marquee duration={48} className="kn-ticker-mask">
        {skills.marquee.map((t) => (
          <span key={t} className="kn-ticker-item">
            {t}
            <i aria-hidden="true">✦</i>
          </span>
        ))}
      </Marquee>
    </div>
  );
}
