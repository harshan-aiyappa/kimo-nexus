"use client";

import { motion } from "framer-motion";
import type { CSSProperties, ElementType } from "react";
import { lineMask, revealViewport } from "@/lib/motion";
import { accentize, plain } from "./accent";

const TAGS = { h1: motion.h1, h2: motion.h2, h3: motion.h3, p: motion.p, div: motion.div } as const;

/**
 * Heading that reveals per-line out of a clipping mask; {accent:…} tokens styled.
 * `trigger="mount"` plays on load (hero) as a CSS animation, so the headline paints with the
 * HTML rather than after hydration; it waits for the intro through html[data-intro]
 * (globals.css). `"view"` plays when scrolled into view (sections), driven by framer: the
 * trigger lives on the heading itself and propagates to the lines, because the lines start
 * clipped by their mask and observing them directly would never report them visible.
 */
export function SplitText({
  lines,
  as = "h2",
  className,
  style,
  trigger = "mount",
  id,
}: {
  lines: readonly string[];
  as?: keyof typeof TAGS;
  className?: string;
  style?: CSSProperties;
  trigger?: "mount" | "view";
  id?: string;
}) {
  const label = lines.map(plain).join(" ");
  if (trigger === "mount") {
    const Plain: ElementType = as;
    return (
      <Plain id={id} className={className} style={style} aria-label={label}>
        {lines.map((line, i) => (
          <span key={i} className="kn-mline" aria-hidden="true">
            <span className="kn-min kn-min--css" style={{ "--i": i } as CSSProperties}>
              {accentize(line)}
            </span>
          </span>
        ))}
      </Plain>
    );
  }
  const Tag = TAGS[as];
  return (
    <Tag id={id} className={className} style={style} aria-label={label} initial="hidden" whileInView="show" viewport={revealViewport}>
      {lines.map((line, i) => (
        <span key={i} className="kn-mline" aria-hidden="true">
          <motion.span className="kn-min" custom={i} variants={lineMask}>
            {accentize(line)}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
