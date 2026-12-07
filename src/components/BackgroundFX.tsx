"use client";

import { useEffect, useRef } from "react";
import { FINE_POINTER } from "./ui/useMedia";

/**
 * Atmosphere behind the hero, built so the browser's compositor does the work (the old rAF
 * dot-grid canvas repainted every scroll frame; docs/design/REVAMP_2027.md §Motion):
 *
 * - Signal field: accent sine lines drifting sideways like an oscilloscope trace. Each line is
 *   an HTML layer animated with transform only; it swells while Ask AI streams an answer
 *   (html[data-ask-busy]), so the page "listens" when the model talks.
 * - Lit grid: the hairline grid picks up the accent under a fine pointer. Pointer moves write
 *   two CSS variables in one rAF per move, never a running loop.
 * - Drift glow and film grain, as before.
 *
 * Everything pauses once the hero leaves the viewport and stops under reduced motion.
 */

const W = 1200; // one tile; the SVG is two tiles wide and slides by one, so the loop is seamless

/** Sine path across two tiles, with `cycles` whole waves per tile so the ends meet. */
function wave(amp: number, cycles: number, h: number) {
  const step = 12;
  let d = "";
  for (let x = 0; x <= W * 2; x += step) {
    const y = h / 2 + amp * Math.sin((x / W) * cycles * 2 * Math.PI);
    d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
  }
  return d;
}

// amplitude, cycles per tile, drift seconds, reverse, breathe delay, opacity
const LINES = [
  [26, 2, 46, false, 0, 0.55],
  [38, 1, 62, true, -3, 0.35],
  [18, 3, 38, false, -6, 0.45],
  [46, 1, 80, false, -2, 0.22],
  [12, 4, 30, true, -5, 0.3],
] as const;
const H = 120;

export function BackgroundFX() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Pause every animation in the field while the hero is off screen.
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-off", !e.isIntersecting), { rootMargin: "80px" });
    io.observe(el);

    const fine = window.matchMedia(FINE_POINTER).matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce) return () => io.disconnect();

    let frame = 0;
    let x = 0;
    let y = 0;
    const onMove = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${x - r.left}px`);
        el.style.setProperty("--my", `${y - r.top}px`);
        el.setAttribute("data-lit", "");
      });
    };
    const onLeave = () => el.removeAttribute("data-lit");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div ref={ref} className="kn-bg" aria-hidden="true">
        <div className="kn-bg-grid" />
        <div className="kn-bg-grid kn-bg-grid--lit" />
        <div className="kn-bg-glow" />
        <div className="kn-sigfield">
          {LINES.map(([amp, cycles, dur, rev, delay, op], i) => (
            <div key={i} className="kn-sigfield-line" style={{ top: `${18 + i * 13}%`, opacity: op, animationDelay: `${delay}s` }}>
              <svg
                viewBox={`0 0 ${W * 2} ${H}`}
                preserveAspectRatio="none"
                className={rev ? "kn-sigfield-svg kn-sigfield-svg--rev" : "kn-sigfield-svg"}
                style={{ animationDuration: `${dur}s` }}
              >
                <path d={wave(amp, cycles, H)} />
              </svg>
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="kn-grain" />
    </>
  );
}
