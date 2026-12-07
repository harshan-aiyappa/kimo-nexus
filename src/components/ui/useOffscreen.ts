"use client";

import { useEffect, type RefObject } from "react";

/**
 * Marks an element `data-offscreen` while it's out of the viewport, so CSS can pause its
 * animations (globals.css). Animations nobody can see still cost style work every frame.
 */
export function useOffscreen(ref: RefObject<HTMLElement | null>, margin = "80px") {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
}
