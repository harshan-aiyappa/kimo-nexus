"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projects, type Project } from "@/lib/work";
import { scrollToId } from "@/lib/scroll";
import type { SiteAction } from "@/lib/assistant/prompt";
import { BackgroundFX } from "./BackgroundFX";
import { IslandNav } from "./IslandNav";
import { Cursor } from "./Cursor";
import { SignalThread } from "./SignalThread";
import { IntroLoader } from "./IntroLoader";
import { Footer } from "./Footer";
import { ProjectModal } from "./ProjectModal";
import { CommandPalette, type Mode } from "./CommandPalette";
import { Hero } from "./sections/Hero";
import { Ticker } from "./sections/Ticker";
import type { EvalSnapshot } from "@/lib/evals/latest";
import { About } from "./sections/About";
import { Services } from "./sections/Services";
import { Skills } from "./sections/Skills";
import { Work } from "./sections/Work";
import { Experience } from "./sections/Experience";
import { Testimonials } from "./sections/Testimonials";
import { Contact } from "./sections/Contact";
import posthog from "posthog-js";

type PaletteState = { open: boolean; mode: Mode; question?: string };

export function Portfolio({ evals }: { evals: EvalSnapshot }) {
  const [modalProject, setModalProject] = useState<Project | null>(null);
  const [palette, setPalette] = useState<PaletteState>({ open: false, mode: "jump" });
  // Lifted out of Work so the assistant can filter the grid.
  const [workFilter, setWorkFilter] = useState("All");
  // The hero headline holds its reveal until the intro has lifted (or was skipped).
  const [introDone, setIntroDone] = useState(false);
  const markIntroDone = useCallback(() => setIntroDone(true), []);
  // Both overlays lock body scroll and sit above the page, so navigation the
  // assistant proposes is staged here and runs once the palette is out of the way.
  const pendingRef = useRef<{ scroll?: string; project?: Project } | null>(null);

  const openAsk = useCallback((question?: string) => setPalette({ open: true, mode: "ask", question }), []);
  const captureProjectOpen = useCallback((project: Project, source: "work_section" | "command_palette" | "assistant_recommendation") => {
    if (!posthog.__loaded) return;
    posthog.capture("portfolio_project_opened", {
      project_id: project.id,
      project_category: project.category,
      source,
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        setPalette((p) => (p.open ? { ...p, open: false } : { open: true, mode: "jump" }));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const handleAction = useCallback((a: SiteAction) => {
    if (a.kind === "filter_work") {
      setWorkFilter(a.value); // applies now; visible as soon as the palette closes
      pendingRef.current = { scroll: "#archive" };
    } else if (a.kind === "scroll_to") {
      pendingRef.current = { scroll: `#${a.value}` };
    } else if (a.kind === "open_project") {
      const p = projects.find((x) => x.id === a.value);
      if (p) pendingRef.current = { project: p };
    }
  }, []);

  // An explicit pick (a Jump result, a citation chip) outranks whatever the
  // assistant staged — otherwise the staged nav would fire a frame later and win.
  const openProject = useCallback((p: Project) => {
    pendingRef.current = null;
    captureProjectOpen(p, "command_palette");
    setModalProject(p);
  }, [captureProjectOpen]);

  const closePalette = useCallback(() => {
    setPalette((p) => ({ ...p, open: false, question: undefined }));
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    // Next frame: the palette's scroll lock is released by then.
    requestAnimationFrame(() => {
      if (pending.project) {
        captureProjectOpen(pending.project, "assistant_recommendation");
        setModalProject(pending.project);
      } else if (pending.scroll) scrollToId(pending.scroll);
    });
  }, [captureProjectOpen]);

  // overflow-x:clip contains the background FX horizontally WITHOUT creating a
  // scroll container (overflow:hidden would break position:sticky in Work/Experience).
  return (
    <div style={{ position: "relative", minHeight: "100dvh", overflowX: "clip" }}>
      <a href="#main-content" className="kn-skip">Skip to content</a>
      <IntroLoader onDone={markIntroDone} />
      <BackgroundFX />
      <SignalThread />
      <IslandNav onAsk={() => openAsk()} ready={introDone} />
      <Cursor />

      <main id="main-content" tabIndex={-1} style={{ outline: "none" }}>
        <Hero onScrollTo={scrollToId} onAsk={openAsk} ready={introDone} />
        <Ticker />
        <About evals={evals} />
        <Work onOpenProject={(project) => {
          captureProjectOpen(project, "work_section");
          setModalProject(project);
        }} filter={workFilter} onFilterChange={setWorkFilter} />
        <Services />
        <Skills />
        <Experience />
        <Testimonials />
        <Contact />
      </main>
      <Footer />

      <ProjectModal project={modalProject} onClose={() => setModalProject(null)} />
      <CommandPalette open={palette.open} initialMode={palette.mode} initialQuestion={palette.question} onClose={closePalette} onOpenProject={openProject} onAction={handleAction} />
    </div>
  );
}
