"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { setLenis } from "@/lib/scroll";

/**
 * Lenis smooth scrolling for wheel/trackpad. Not started under reduced motion (native
 * scrolling is the accessible default). The instance is registered with lib/scroll so every
 * programmatic scroll goes through it — otherwise a click during wheel momentum is eaten.
 *
 * The frame loop sleeps when the page is still: it runs only while Lenis is scrolling, and
 * wakes on input (wheel, touch, keys, pointer) or a programmatic scrollTo. An always-on rAF
 * loop kept the main thread busy at idle.
 */
const IDLE_FRAMES = 20; // keep ticking briefly after scrolling stops, for the last easing frames

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 2,
    });

    let raf = 0;
    let idle = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      idle = lenis.isScrolling ? 0 : idle + 1;
      raf = idle > IDLE_FRAMES ? 0 : requestAnimationFrame(loop);
    };
    const wake = () => {
      idle = 0;
      if (raf) return;
      // Re-sync Lenis's clock first, or the first frame after a long sleep would see a huge
      // time step and finish the next eased scroll instantly.
      lenis.raf(performance.now());
      raf = requestAnimationFrame(loop);
    };

    const scrollTo = lenis.scrollTo.bind(lenis);
    lenis.scrollTo = (...args: Parameters<Lenis["scrollTo"]>) => {
      wake();
      return scrollTo(...args);
    };
    setLenis(lenis);

    const events = ["wheel", "touchstart", "keydown", "pointerdown", "scroll"] as const;
    const opts = { passive: true, capture: true };
    events.forEach((e) => window.addEventListener(e, wake, opts));
    wake();
    return () => {
      events.forEach((e) => window.removeEventListener(e, wake, opts));
      cancelAnimationFrame(raf);
      setLenis(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
