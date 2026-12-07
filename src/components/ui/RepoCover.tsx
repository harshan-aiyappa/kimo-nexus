import { featuredProjects, projects, type Project } from "@/lib/work";
import data from "@/lib/repoLanguages.json";
import { GitBranch } from "lucide-react";
import { CoverGlyph } from "./CoverGlyph";

type Lang = { name: string; pct: number };
const repos = data.repos as Record<string, Lang[]>;

/** The repo slug behind a project's GitHub URL, if any. */
export const repoSlug = (p: Project) => p.url.match(/github\.com\/harshan-aiyappa\/([\w.-]+)/)?.[1] ?? null;

// Grey ramp, darkest first: the dominant language gets full ink.
const SHADE = ["var(--ink)", "color-mix(in srgb, var(--ink) 62%, var(--surface-2))", "color-mix(in srgb, var(--ink) 38%, var(--surface-2))", "color-mix(in srgb, var(--ink) 20%, var(--surface-2))"];

// Background texture, cycled by the project's position (featured order first) so neighbouring
// gallery cards never share one, and a project looks the same in the gallery, archive and modal.
const PATTERNS = ["grid", "dots", "diag", "scan", "rings"] as const;
const patternFor = (p: Project) => {
  const f = featuredProjects.findIndex((x) => x.title === p.title);
  const i = f >= 0 ? f : projects.findIndex((x) => x.title === p.title);
  return PATTERNS[Math.max(i, 0) % PATTERNS.length];
};

/**
 * Project cover built from real data: category, a line drawing of the domain (CoverGlyph), the
 * repo path and the repo's actual language breakdown (GitHub API snapshot,
 * scripts/sync-repo-languages.mjs). No title: the card, row and drawer already print it, and a
 * second copy in display type was the loudest thing on every card.
 */
export function RepoCover({ project: p, index, compact }: { project: Project; index?: number; compact?: boolean }) {
  const slug = repoSlug(p);
  const langs = (slug && repos[slug]) || [];
  return (
    <div className={compact ? "kn-cover kn-cover--compact" : "kn-cover"} data-pat={patternFor(p)} aria-hidden="true">
      <div className="kn-cover-top">
        <span>{p.category}</span>
        {index !== undefined ? <span className="kn-cover-no">{String(index + 1).padStart(2, "0")}</span> : null}
      </div>
      <CoverGlyph project={p} />
      {langs.length ? (
        <div className="kn-cover-langs">
          {/* Labelled, because a demo UI can outweigh the core service (a Python pipeline with a
              TypeScript dashboard reads as "TypeScript"): this is the repo's code, not the stack. */}
          <div className="kn-cover-cap">Repo languages</div>
          <div className="kn-cover-bar">
            {langs.map((l, i) => (
              <i key={l.name} style={{ width: `${l.pct}%`, background: l.name === "Other" ? "var(--hairline)" : SHADE[Math.min(i, SHADE.length - 1)] }} />
            ))}
          </div>
          <div className="kn-cover-legend">
            {langs
              .filter((l) => l.name !== "Other")
              .slice(0, 3)
              .map((l, i) => (
                <span key={l.name}>
                  <b style={{ background: SHADE[Math.min(i, SHADE.length - 1)] }} />
                  {l.name} <em>{Math.round(l.pct)}%</em>
                </span>
              ))}
          </div>
          {/* Not a URL: the whole card is a button, so a link can't live here. The drawer has "View on GitHub". */}
          {!compact && slug ? (
            <div className="kn-cover-path">
              <GitBranch size={12} strokeWidth={1.8} aria-hidden="true" /> {slug}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
