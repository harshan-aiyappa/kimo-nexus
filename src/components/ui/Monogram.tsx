"use client";

import type { CSSProperties } from "react";
import { usePenDraw } from "./usePenDraw";

// "HA" in the footer signature's pen: the H's two downstrokes, the A's legs in one up-and-down
// stroke, then a single swipe through both as their shared crossbar (the long line from the
// signature, in miniature). 44×44, optically centred on the progress ring.
const STROKES = [
  { d: "M15.2 13.4L14 30.6", at: 0, dur: 150 },
  { d: "M20.4 11.8L19.2 32.2", at: 210, dur: 160 },
  { d: "M21.6 31.6L26.8 12.6L31.4 31.2", at: 430, dur: 240 },
  { d: "M9.6 23.4C17 22.6 26 23 34.8 24.8", at: 740, dur: 200 },
];
const TOTAL = 940;

/** Writes itself once the page is revealed (`ready`), and again on hover. Decorative. */
export function Monogram({ ready }: { ready: boolean }) {
  const ref = usePenDraw<SVGSVGElement>({ total: TOTAL, trigger: "ready", ready, delay: 350, replay: ["pointerenter"], replayOn: "control" });
  return (
    <svg ref={ref} className="kn-pen kn-monogram" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        {STROKES.map((s, i) => (
          <path key={i} d={s.d} pathLength={1} style={{ "--at": `${s.at}ms`, "--dur": `${s.dur}ms` } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}
