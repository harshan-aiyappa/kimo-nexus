"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";

type Theme = "light" | "dark";

type ThemeContextValue = {
  theme: Theme;
  /** Toggle theme; pass the click origin to animate the clip-path wipe from there. */
  toggle: (origin?: { x: number; y: number }) => void;
  mounted: boolean;
};

// View Transitions API (not in every TS DOM lib version).
type ViewTransition = { ready: Promise<void>; finished: Promise<void> };
type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => ViewTransition;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

// The theme-color metas are keyed to the OS scheme, but the page keeps its own theme (default
// dark), so point both at the canvas actually on screen. Values match --canvas in globals.css.
function syncThemeColor(theme: Theme) {
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = theme === "dark" ? "#0a0a0a" : "#f4f4f4"));
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  syncThemeColor(theme);
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within <Providers>");
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  // The inline boot script in <head> already set the class before paint (no FOUC);
  // reflect whatever it decided into React state.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const current: Theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
      syncThemeColor(current);
      setTheme(current);
      setMounted(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const toggle = useCallback((origin?: { x: number; y: number }) => {
    // Read the current theme from the DOM (source of truth after the boot script) and do all
    // side effects here — never inside a setState updater, which React may run twice.
    const next: Theme = document.documentElement.classList.contains("dark") ? "light" : "dark";
    try {
      localStorage.setItem("kn-theme", next);
    } catch {
      /* ignore */
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as ViewTransitionDocument;
    if (!reduce && origin && typeof doc.startViewTransition === "function") {
      const root = document.documentElement;
      root.style.setProperty("--wx", `${origin.x}px`);
      root.style.setProperty("--wy", `${origin.y}px`);
      const t = doc.startViewTransition(() => applyTheme(next));
      // Skipped transitions (rapid toggles / unfocused tab) reject these — swallow them.
      t.ready.catch(() => {});
      t.finished.catch(() => {});
    } else {
      applyTheme(next);
    }
    setTheme(next);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggle, mounted }}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeContext.Provider>
  );
}
