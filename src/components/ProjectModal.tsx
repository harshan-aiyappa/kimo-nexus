"use client";

import { useRef } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen, FileText, Lock, X } from "lucide-react";
import { ease } from "@/lib/motion";
import type { Project } from "@/lib/work";
import { caseStudies, type CaseStudy } from "@/lib/caseStudies";
import { ProjectThumb } from "./ui/ProjectThumb";
import { RepoCover } from "./ui/RepoCover";
import posthog from "posthog-js";
import { useDialog } from "./ui/useDialog";

const chip: React.CSSProperties = { fontFamily: "var(--fm)", fontSize: 11, color: "var(--ink-2)", border: "1px solid var(--hairline)", borderRadius: 999, padding: "3px 10px" };

function RepoLink({ p }: { p: Project }) {
  return (
    <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={() => {
      if (posthog.__loaded) posthog.capture("portfolio_repository_opened", { project_id: p.id, project_category: p.category });
    }} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 46, padding: "0 20px", borderRadius: 12, background: "var(--fill)", color: "var(--fill-ink)", fontWeight: 600, fontSize: 14 }}>
      View on GitHub <ArrowUpRight size={16} strokeWidth={2} />
    </a>
  );
}

/** Problem → flow → decisions → failure handling, for the six featured repos. */
function CaseStudyBody({ p, cs }: { p: Project; cs: CaseStudy }) {
  return (
    <div className="kn-case">
      <section className="kn-case-sec">
        <h4 className="kn-label">Problem</h4>
        <p className="kn-case-problem">{cs.problem}</p>
      </section>

      <section className="kn-case-sec">
        <h4 className="kn-label">Data flow</h4>
        <ol className="kn-flow">
          {cs.flow.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className="kn-case-sec">
        <h4 className="kn-label">Decisions</h4>
        <ul className="kn-dec">
          {cs.decisions.map((d) => (
            <li key={d.choice}>
              <p className="kn-dec-head">
                <strong>{d.choice}</strong> <span>over {d.over}</span>
              </p>
              <p>{d.why}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="kn-case-sec">
        <h4 className="kn-label">When it breaks</h4>
        <dl className="kn-fail">
          {cs.failures.map((f) => (
            <div key={f.when}>
              <dt>{f.when}</dt>
              <dd>{f.then}</dd>
            </div>
          ))}
        </dl>
      </section>

      {cs.params?.length ? (
        <section className="kn-case-sec">
          <h4 className="kn-label">Design parameters</h4>
          <div className="kn-case-chips">
            {cs.params.map((x) => (
              <span key={x} className="kn-chip">{x}</span>
            ))}
          </div>
        </section>
      ) : null}

      <section className="kn-case-sec">
        <h4 className="kn-label">Stack</h4>
        <div className="kn-case-chips">
          {p.tech.map((t) => (
            <span key={t} style={chip}>{t}</span>
          ))}
        </div>
      </section>

      <div className="kn-case-actions">
        <RepoLink p={p} />
        <a className="kn-case-doc" href={`${p.url}/blob/main/${cs.doc}`} target="_blank" rel="noopener noreferrer" onClick={() => {
          if (posthog.__loaded) posthog.capture("portfolio_architecture_doc_opened", { project_id: p.id });
        }}>
          <FileText size={15} strokeWidth={1.8} aria-hidden="true" /> Architecture doc
        </a>
      </div>
      <p className="kn-case-note">Condensed from the repo&apos;s architecture and failure docs. Design notes, not production measurements.</p>
    </div>
  );
}

export function ProjectModal({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useDialog(!!project, onClose, panelRef, closeRef);

  if (!project) return null;
  const p = project;
  const cs = p.action === "repo" ? caseStudies[p.id] : undefined;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="kn-modal-title" data-lenis-prevent className={cs ? "kn-modal kn-modal--drawer" : "kn-modal"}>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} onClick={onClose} aria-hidden="true" className="kn-modal-scrim" />
      <motion.div
        ref={panelRef}
        initial={cs ? { opacity: 0, x: 56 } : { opacity: 0, y: 28, scale: 0.97 }}
        animate={cs ? { opacity: 1, x: 0 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: ease.out }}
        data-hidescroll
        className="kn-modal-panel"
      >
        {cs ? (
          // Drawers scroll a long read: the close button gets a solid strip instead of floating over the text.
          <div className="kn-modal-bar">
            <span className="kn-modal-bar-title" aria-hidden="true">{p.title}</span>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="kn-modal-close">
              <X size={18} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="kn-modal-close">
            <X size={18} strokeWidth={2} />
          </button>
        )}
        <div className="kn-thumb-wrap">
          {p.action === "repo" ? <RepoCover project={p} /> : <ProjectThumb project={p} sizes="(max-width: 640px) 100vw, 560px" />}
        </div>
        <div style={{ padding: "clamp(22px, 3vw, 32px)" }}>
          <p style={{ fontFamily: "var(--fm)", fontSize: 11, textTransform: "uppercase", letterSpacing: ".14em", color: "var(--accent)", margin: "0 0 8px" }}>{p.category}{cs ? " · case study" : ""}</p>
          <h3 id="kn-modal-title" style={{ fontFamily: "var(--fd)", fontWeight: 700, fontSize: cs ? "clamp(26px, 3vw, 34px)" : 26, letterSpacing: "-.02em", margin: "0 0 14px" }}>{p.title}</h3>
          <p style={{ color: "var(--ink-2)", fontSize: 15, lineHeight: 1.65, margin: "0 0 18px" }}>{p.desc}</p>
          {cs ? (
            <CaseStudyBody p={p} cs={cs} />
          ) : (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 22 }}>
                {p.tech.map((t) => (
                  <span key={t} style={chip}>{t}</span>
                ))}
              </div>
              {p.action === "repo" ? (
                <RepoLink p={p} />
              ) : p.action === "prop" ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600, color: "var(--muted)" }}>
                  <Lock size={15} strokeWidth={1.8} /> Proprietary — source under NDA
                </span>
              ) : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600, color: "var(--muted)" }}>
                  <BookOpen size={16} strokeWidth={1.7} /> Academic research project
                </span>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
