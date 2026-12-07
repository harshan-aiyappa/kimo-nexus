"use client";

import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { useOffscreen } from "./useOffscreen";

/**
 * Infinite CSS marquee. `repeat` tiles short content so one copy is wider than the viewport
 * (otherwise the loop shows a gap); the track then holds two such copies and slides -50%.
 * Only the very first tile is exposed to assistive tech; every repeat is aria-hidden, and
 * under reduced motion the repeats are hidden and the track stops (globals.css). Layout lives in
 * the .kn-track-copy class, not inline, so that rule can hide them: an inline display would win.
 * The track pauses while off screen: in Chrome a running marquee still costs a style pass per frame.
 */
export function Marquee({ children, duration = 40, reverse = false, repeat = 1, className, style }: { children: ReactNode; duration?: number; reverse?: boolean; repeat?: number; className?: string; style?: CSSProperties }) {
  const tiles = (hideFirst: boolean) =>
    Array.from({ length: repeat }, (_, i) =>
      i === 0 && !hideFirst ? (
        <Fragment key={i}>{children}</Fragment>
      ) : (
        <div key={i} aria-hidden="true" className="kn-track-copy">
          {children}
        </div>
      ),
    );
  const ref = useRef<HTMLDivElement>(null);
  useOffscreen(ref);
  return (
    <div ref={ref} className={className} style={{ overflow: "hidden", ...style }}>
      <div className="kn-track" data-rev={reverse} style={{ "--dur": `${duration}s` } as CSSProperties}>
        <div className="kn-track-copy">{tiles(false)}</div>
        <div className="kn-track-copy" aria-hidden="true">
          {tiles(true)}
        </div>
      </div>
    </div>
  );
}
