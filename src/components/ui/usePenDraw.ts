"use client";

import { useEffect, useRef } from "react";

/**
 * Drives a pen-drawn SVG (class `kn-pen`): each <path> has pathLength 1 and its own --at / --dur,
 * and CSS draws it by animating stroke-dashoffset 1 → 0. States, on the svg's data-state:
 *   none     server render, no JS, reduced motion: fully drawn, nothing hidden
 *   armed    mounted, waiting for its trigger: strokes hidden
 *   signing  drawing
 *   signed   done; dash styles dropped so the final render is the plain paths
 *
 * trigger "view" signs when the svg scrolls into view (with `repeat`, it re-arms once fully out of
 * view, so it writes itself again on every visit); "ready" signs once `ready` turns true (after
 * `delay` ms). `replay` events re-sign it, on the svg itself or, with replayOn "control", on its
 * closest button or link. A click restarts at once; a hover never restarts a drawing mid-way.
 */
export function usePenDraw<T extends SVGSVGElement>({
  total,
  trigger,
  ready = true,
  delay = 0,
  replay = [],
  replayOn = "self",
  repeat = false,
  threshold = 0.5,
}: {
  total: number;
  trigger: "view" | "ready";
  ready?: boolean;
  delay?: number;
  replay?: ("click" | "pointerenter")[];
  replayOn?: "self" | "control";
  repeat?: boolean;
  threshold?: number;
}) {
  const ref = useRef<T>(null);
  const signRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (trigger === "view" && typeof IntersectionObserver === "undefined") return;

    let done = 0;
    let started = -Infinity;
    const sign = () => {
      started = performance.now();
      svg.dataset.state = "armed";
      svg.getBoundingClientRect(); // flush styles so the animations restart on replay
      svg.dataset.state = "signing";
      window.clearTimeout(done);
      done = window.setTimeout(() => (svg.dataset.state = "signed"), total + 120);
    };
    const again = () => {
      if (performance.now() - started > total + 120) sign();
    };
    svg.dataset.state = "armed";
    signRef.current = sign;

    let io: IntersectionObserver | undefined;
    if (trigger === "view") {
      io = new IntersectionObserver(
        (entries) => {
          const e = entries[entries.length - 1];
          if (e.intersectionRatio >= threshold && svg.dataset.state === "armed") {
            sign();
            if (!repeat) io?.disconnect();
          } else if (repeat && !e.isIntersecting && svg.dataset.state === "signed") {
            svg.dataset.state = "armed"; // out of sight: ready to write itself again next visit
          }
        },
        { threshold: [0, threshold] },
      );
      io.observe(svg);
    }
    const target: Element | null = replayOn === "control" ? svg.closest("button, a") : svg;
    const handlers = replay.map((type) => [type, type === "click" ? sign : again] as const);
    handlers.forEach(([type, fn]) => target?.addEventListener(type, fn));

    return () => {
      io?.disconnect();
      handlers.forEach(([type, fn]) => target?.removeEventListener(type, fn));
      window.clearTimeout(done);
      signRef.current = null;
      delete svg.dataset.state;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `replay` is a literal per call site
  }, [total, trigger, replayOn, repeat, threshold]);

  useEffect(() => {
    if (trigger !== "ready" || !ready) return;
    const id = window.setTimeout(() => signRef.current?.(), delay);
    return () => window.clearTimeout(id);
  }, [trigger, ready, delay]);

  return ref;
}
