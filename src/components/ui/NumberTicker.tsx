"use client";

import { useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

/**
 * Counts up to `value` once when scrolled into view; respects reduced motion.
 * Renders the final value on the server and first paint (crawlers, link previews,
 * no-JS); only tickers that start well below the fold reset to 0 and animate, so nothing
 * flashes. One sitting just under the fold (the hero stats at 1280×720) keeps its value:
 * resetting it left "0.0 / 0+ / 0+" on the first screen until the visitor scrolled.
 * While it counts, assistive tech reads the final value from a hidden twin and the moving
 * digits are aria-hidden, so a focused link never announces "0%". At rest it is one plain
 * number, so page text (crawlers, copy-paste) never reads "100100%".
 */
/** How far below the fold a ticker may start and still skip the count-up, as a share of the viewport. */
const FOLD_SLACK = 0.2;

export function NumberTicker({
  value,
  dec = 0,
  suffix = "",
  className,
  style,
}: {
  value: number;
  dec?: number;
  suffix?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const [counting, setCounting] = useState(false);
  const armed = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * (1 + FOLD_SLACK) && r.bottom > 0) return;
    armed.current = true;
    const raf = requestAnimationFrame(() => {
      setCounting(true);
      setDisplay(0);
    });
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  useEffect(() => {
    if (!inView || !armed.current) return;
    armed.current = false;
    let raf = 0;
    const dur = 1400;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setDisplay(value);
        setCounting(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref} className={className} style={style}>
      {counting ? (
        <>
          <span className="kn-sr">{`${value.toFixed(dec)}${suffix}`}</span>
          <span aria-hidden="true">{`${display.toFixed(dec)}${suffix}`}</span>
        </>
      ) : (
        `${display.toFixed(dec)}${suffix}`
      )}
    </span>
  );
}
