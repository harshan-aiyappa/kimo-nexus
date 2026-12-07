"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Sparkles } from "lucide-react";
import { useDialog } from "./ui/useDialog";
import { assistant, proofPages, sections } from "@/lib/content";
import { projects, type Project } from "@/lib/work";
import { scrollToId } from "@/lib/scroll";
import type { SiteAction } from "@/lib/assistant/prompt";
import { AskPanel } from "./assistant/AskPanel";

type Item =
  | { type: "Section"; label: string; target: string }
  | { type: "Page"; label: string; href: string; hint: string; keywords: string }
  | { type: "Project"; label: string; category: string; project: Project };
type Hit = { item: Item; score: number; via?: string };

/**
 * Every query word has to appear somewhere in the item: title, category, group, description or
 * any stack entry. Title hits rank first, then stack hits (shown as the row's hint), then text.
 */
function search(all: Item[], q: string): Hit[] {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return all.map((item) => ({ item, score: 0 }));
  const hits: Hit[] = [];
  for (const item of all) {
    const title = item.label.toLowerCase();
    const tech = item.type === "Project" ? item.project.tech : [];
    const text = item.type === "Project" ? [item.category, item.project.group, item.project.desc].join(" ").toLowerCase() : item.type === "Page" ? `${item.hint} ${item.keywords}`.toLowerCase() : "";
    let score = 0;
    let via: string | undefined;
    const ok = words.every((w) => {
      if (title.includes(w)) return (score += 3);
      const t = tech.find((x) => x.toLowerCase().includes(w));
      if (t) {
        via ??= t;
        return (score += 2);
      }
      if (text.includes(w)) return (score += 1);
      return false;
    });
    if (ok) hits.push({ item, score, via });
  }
  return hits.sort((a, b) => b.score - a.score);
}
export type Mode = "jump" | "ask";

const tabBtn = (active: boolean): React.CSSProperties => ({
  height: 30,
  padding: "0 12px",
  borderRadius: 8,
  border: `1px solid ${active ? "transparent" : "var(--hairline)"}`,
  background: active ? "var(--fill)" : "transparent",
  color: active ? "var(--fill-ink)" : "var(--muted)",
  fontSize: 12.5,
  fontWeight: 500,
  fontFamily: "inherit",
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: 6,
});

export function CommandPalette({
  open,
  onClose,
  onOpenProject,
  onAction,
  initialMode = "jump",
  initialQuestion,
}: {
  open: boolean;
  onClose: () => void;
  onOpenProject: (p: Project) => void;
  onAction: (a: SiteAction) => void;
  /** Which tab to land on when opened (the hero Ask bar opens straight into Ask). */
  initialMode?: Mode;
  /** A question to ask as soon as the Ask tab mounts. */
  initialQuestion?: string;
}) {
  const [mode, setMode] = useState<Mode>("jump");
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);
  const [askQ, setAskQ] = useState<string | undefined>(undefined);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(open, onClose, panelRef, inputRef);

  const all: Item[] = useMemo(
    () => [
      ...sections.map((s) => ({ type: "Section" as const, label: s.label, target: `#${s.id}` })),
      ...proofPages.map((p) => ({ type: "Page" as const, label: p.label, href: p.href, hint: p.hint, keywords: p.keywords })),
      ...projects.map((p) => ({ type: "Project" as const, label: p.title, category: p.category, project: p })),
    ],
    [],
  );
  const filtered = useMemo(() => search(all, q), [q, all]);
  // With a query, the last row hands it to Ask AI, so a search never dead-ends.
  const rows = q.trim() ? filtered.length + 1 : filtered.length;

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      setMode(initialMode);
      setQ("");
      setHi(0);
      setAskQ(undefined);
      inputRef.current?.focus();
    }, 0);
    return () => window.clearTimeout(t);
  }, [open, initialMode]);
  useEffect(() => {
    const row = listRef.current?.querySelectorAll<HTMLElement>(".kn-pal-row")[hi];
    row?.scrollIntoView({ block: "nearest" });
  }, [hi]);

  if (!open) return null;

  const select = (i: number) => {
    if (i === filtered.length && q.trim()) {
      setAskQ(q.trim());
      setMode("ask");
      return;
    }
    const it = filtered[i]?.item;
    if (!it) return;
    onClose();
    if (it.type === "Section") scrollToId(it.target);
    else if (it.type === "Page") router.push(it.href);
    else onOpenProject(it.project);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((h) => Math.min(rows - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      select(hi);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      data-lenis-prevent
      className="kn-pal-wrap"
      style={{ position: "fixed", inset: 0, zIndex: 150, display: "flex", alignItems: "flex-start", justifyContent: "center" }}
    >
      <div onClick={onClose} aria-hidden="true" style={{ position: "absolute", inset: 0, background: "color-mix(in srgb,var(--canvas) 66%,transparent)", backdropFilter: "blur(6px)", WebkitBackdropFilter: "blur(6px)" }} />
      <motion.div ref={panelRef} initial={{ opacity: 0, y: -14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} style={{ position: "relative", width: mode === "ask" ? "min(620px,100%)" : "min(560px,100%)", border: "1px solid var(--hairline)", borderRadius: 24, background: "var(--surface)", boxShadow: "var(--shadow-card), var(--inner)", overflow: "hidden", display: "flex", flexDirection: "column", minHeight: 0 }}>
        {/* mode switch */}
        <div role="tablist" aria-label="Palette mode" style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 12px", borderBottom: "1px solid var(--hairline)" }}>
          <button type="button" role="tab" aria-selected={mode === "jump"} onClick={() => setMode("jump")} style={tabBtn(mode === "jump")}>
            <Search size={14} strokeWidth={1.9} />
            {assistant.tabs.jump}
          </button>
          <button type="button" role="tab" aria-selected={mode === "ask"} onClick={() => setMode("ask")} style={tabBtn(mode === "ask")}>
            <Sparkles size={14} strokeWidth={1.9} />
            {assistant.tabs.ask}
          </button>
          <span style={{ marginLeft: "auto", fontFamily: "var(--fm)", fontSize: 10.5, color: "var(--muted)", border: "1px solid var(--hairline)", borderRadius: 6, padding: "3px 7px" }}>ESC</span>
        </div>

        {mode === "jump" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px 16px", borderBottom: "1px solid var(--hairline)" }}>
              <span style={{ color: "var(--muted)", display: "flex" }}><Search size={18} strokeWidth={1.8} /></span>
              <input ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setHi(0); }} onKeyDown={onKey} type="text" role="combobox" aria-expanded aria-controls="kn-pal-list" aria-autocomplete="list" placeholder="Jump to a section, project or technology…" style={{ flex: 1, minWidth: 0, border: 0, background: "transparent", color: "var(--ink)", fontSize: 16, fontFamily: "inherit", outline: "none" }} />
            </div>
            <div id="kn-pal-list" ref={listRef} role="listbox" aria-label="Results" data-hidescroll style={{ maxHeight: "52vh", overflow: "auto", overscrollBehavior: "contain", padding: 8 }}>
              {filtered.map(({ item: it, via }, i) => (
                <button key={`${it.type}-${it.label}`} type="button" role="option" aria-selected={i === hi} className="kn-pal-row" onClick={() => select(i)} onMouseMove={() => setHi(i)} data-active={i === hi}>
                  <span style={{ fontSize: 14 }}>
                    {it.label}
                    {it.type === "Page" ? <span className="kn-pal-sub">{it.hint}</span> : null}
                  </span>
                  <span className="kn-pal-hint">{via ? `${via} · ${it.type}` : it.type}</span>
                </button>
              ))}
              {q.trim() ? (
                <button type="button" role="option" aria-selected={hi === filtered.length} className="kn-pal-row kn-pal-row--ask" onClick={() => select(filtered.length)} onMouseMove={() => setHi(filtered.length)} data-active={hi === filtered.length}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 14 }}>
                    <Sparkles size={15} strokeWidth={1.9} className="kn-accent" />
                    {filtered.length ? "Ask AI" : "No direct match. Ask AI"} about “{q.trim()}”
                  </span>
                  <span className="kn-pal-hint">Ask</span>
                </button>
              ) : null}
            </div>
          </>
        ) : (
          <AskPanel
            onOpenProject={(p) => {
              onClose();
              onOpenProject(p);
            }}
            onAction={onAction}
            onClose={onClose}
            initialQuestion={askQ ?? initialQuestion}
          />
        )}
      </motion.div>
    </div>
  );
}
