"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Download, Menu, Moon, Sparkles, Sun, X } from "lucide-react";
import { navLinks, proofPages, sections, site } from "@/lib/content";
import { scrollToId } from "@/lib/scroll";
import { useTheme } from "@/app/providers";
import { ease } from "@/lib/motion";
import { Monogram } from "./ui/Monogram";

const R = 20; // progress ring radius (44px mark)
const C = 2 * Math.PI * R;

/**
 * Floating "island" nav — replaces the sidebar card, icon rail, burger and top progress bar.
 * Monogram doubles as the scroll-progress ring and a back-to-top button; the HA inside is written
 * in the footer signature's pen once the intro has gone (`ready`).
 */
export function IslandNav({ onAsk, ready = true }: { onAsk: () => void; ready?: boolean }) {
  const { theme, toggle, mounted } = useTheme();
  const reduce = useReducedMotion();
  const [active, setActive] = useState("hero");
  const [open, setOpen] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);

  // Over the inverted band, the translucent glass let the band's opposite-theme colour through
  // and the links dropped to ~2.5:1. Watch the strip the nav occupies and go near-opaque there.
  useEffect(() => {
    const nav = navRef.current;
    const bands = [...document.querySelectorAll<HTMLElement>(".kn-band")];
    if (!nav || !bands.length) return;
    let io: IntersectionObserver | null = null;
    const over = new Set<Element>();
    const watch = () => {
      io?.disconnect();
      over.clear();
      nav.removeAttribute("data-over-band");
      const bottom = Math.ceil(nav.getBoundingClientRect().bottom);
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (e.isIntersecting ? over.add(e.target) : over.delete(e.target)));
          nav.toggleAttribute("data-over-band", over.size > 0);
        },
        { rootMargin: `0px 0px -${Math.max(0, window.innerHeight - bottom)}px 0px` },
      );
      bands.forEach((b) => io!.observe(b));
    };
    watch();
    window.addEventListener("resize", watch);
    return () => {
      window.removeEventListener("resize", watch);
      io?.disconnect();
    };
  }, []);

  // Scroll progress → ring (direct DOM write; no re-render per scroll frame).
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      ringRef.current?.setAttribute("stroke-dashoffset", String(C * (1 - p)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll-spy across every section (the pill shows only for linked ones).
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(s.id)).filter((el): el is HTMLElement => !!el);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Mobile sheet: lock page scroll, close on Escape.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const burger = burgerRef.current;
    // Move focus into the sheet; give it back to the burger on close.
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#kn-sheet .kn-sheet-link")?.focus());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      burger?.focus();
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    window.setTimeout(() => scrollToId(`#${id}`), 0);
  };
  const dark = theme === "dark";
  const links = navLinks.map((id) => sections.find((s) => s.id === id)!);

  return (
    <>
      <nav ref={navRef} className="kn-island" aria-label="Primary">
        <button type="button" className="kn-island-mark" onClick={() => go("hero")} aria-label="HA, back to top">
          <svg className="kn-ring" width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r={R} fill="none" stroke="var(--hairline)" strokeWidth="1.5" />
            <circle ref={ringRef} cx="22" cy="22" r={R} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C} />
          </svg>
          <Monogram ready={ready} />
        </button>

        <div className="kn-island-links">
          {links.map((s) => {
            const on = active === s.id;
            return (
              <button key={s.id} type="button" className="kn-island-link" data-active={on} aria-current={on ? "true" : undefined} onClick={() => go(s.id)}>
                {on ? <motion.span layoutId="kn-island-pill" className="kn-island-pill" transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 32 }} /> : null}
                {s.label}
              </button>
            );
          })}
        </div>

        <button type="button" className="kn-island-ask" onClick={onAsk} aria-keyshortcuts="Meta+K Control+K">
          <Sparkles size={15} strokeWidth={2} aria-hidden="true" />
          Ask<span className="kn-sr"> the portfolio assistant</span>
          <kbd aria-hidden="true">⌘K</kbd>
        </button>
        <a href={site.resume} download className="kn-island-icon" aria-label="Download résumé (PDF)" title="Résumé">
          <Download size={18} strokeWidth={1.8} />
        </a>
        <button
          type="button"
          className="kn-island-icon"
          aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
          aria-pressed={dark}
          onClick={(e) => toggle({ x: e.clientX, y: e.clientY })}
        >
          {mounted && !dark ? <Moon size={18} strokeWidth={1.8} /> : <Sun size={18} strokeWidth={1.8} />}
        </button>
        <button ref={burgerRef} type="button" className="kn-island-icon kn-island-burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="kn-sheet" onClick={() => setOpen((o) => !o)}>
          {open ? <X size={20} strokeWidth={2} /> : <Menu size={20} strokeWidth={2} />}
        </button>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="kn-sheet"
            className="kn-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            data-lenis-prevent
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={{ duration: 0.55, ease: ease.out }}
          >
            <nav aria-label="Sections">
              {sections.map((s, i) => (
                <motion.button
                  key={s.id}
                  type="button"
                  className="kn-sheet-link"
                  onClick={() => go(s.id)}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 + i * 0.04, duration: 0.5, ease: ease.out }}
                >
                  <small>{String(i).padStart(2, "0")}</small>
                  {s.label}
                </motion.button>
              ))}
            </nav>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 28 }}>
              <a href={site.resume} download className="kn-btn kn-btn--accent">
                Résumé <Download size={16} strokeWidth={1.8} />
              </a>
              <a href={`mailto:${site.email}`} className="kn-btn kn-btn--ghost">
                Email
              </a>
            </div>
            {/* The proof pages, as in the hero and footer: a phone visitor never sees the hero row once scrolled. */}
            <p className="kn-hero-proof kn-sheet-proof">
              <span className="kn-mono">Hiring?</span>
              <span>
                {proofPages.map((pg, i) => (
                  <Fragment key={pg.href}>
                    {i > 0 ? <span aria-hidden="true"> · </span> : null}
                    <Link href={pg.href} onClick={() => setOpen(false)}>
                      {pg.label}
                    </Link>
                  </Fragment>
                ))}
              </span>
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
