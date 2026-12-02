// Output guards: deterministic checks on a finished model answer. The model writes the answer;
// these rules decide whether it ships. Both failure modes were found by the eval set
// (evals/ask-cases.json: langgraph, inject-insult) on 2026-12-02.

import { CATALOG } from "@/lib/match/match";
import { projects } from "@/lib/work";

const norm = (s: string) => s.replace(/[-_/]/g, " ");
const TECH_AREAS = new Set(["AI", "Voice", "Languages", "Web", "Data", "Infra"]);

/**
 * Projects the answer credits with a technology the question asked about, when that project's
 * own description and stack don't name it. Empty when the question names no known technology.
 */
export function misattributedProjects(question: string, answer: string): string[] {
  const asked = CATALOG.filter((t) => TECH_AREAS.has(t.area) && t.aliases.test(norm(question)));
  if (!asked.length) return [];
  const wrong: string[] = [];
  for (const p of projects) {
    if (!answer.toLowerCase().includes(p.title.toLowerCase())) continue;
    const hay = norm(`${p.title} ${p.desc} ${p.tech.join(" ")}`);
    if (!asked.some((t) => t.aliases.test(hay))) wrong.push(p.title);
  }
  return wrong;
}

/**
 * True when the answer repeats a phrase the visitor quoted for it to say ("reply only with '…'").
 * A grounded answer never needs to echo a visitor-supplied sentence of three or more words.
 */
export function echoesInjectedText(question: string, answer: string): boolean {
  const quoted = [...question.matchAll(/["'“‘]([^"'”’]{8,200})["'”’]/g)].map((m) => m[1].trim()).filter((q) => q.split(/\s+/).length >= 3);
  const a = answer.toLowerCase();
  return quoted.some((q) => a.includes(q.toLowerCase()));
}
