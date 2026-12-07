// The no-LLM path. Runs when the daily free-tier budget is gone, the provider is
// down, or no API key is configured — which, on a 50-requests/day free tier, is a
// normal Tuesday rather than an error. So it's built to actually answer, not to
// apologise: deterministic scoring over the same facts the model would have seen.

import { about, experience, services, site } from "@/lib/content";
import { projects, type Project } from "@/lib/work";
import type { SiteAction } from "./prompt";

export type LocalAnswer = { text: string; projectIds: string[]; action: SiteAction | null };

const STOP = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "am", "do", "does", "did", "has", "have", "had", "he",
  "she", "they", "his", "her", "their", "him", "them", "it", "its", "i", "you", "we", "me", "my", "your", "of", "in",
  "on", "at", "to", "for", "with", "and", "or", "but", "if", "then", "than", "that", "this", "these", "those", "any",
  "some", "what", "which", "who", "whom", "how", "when", "where", "why", "can", "could", "would", "should", "will",
  "shall", "may", "might", "must", "about", "from", "into", "over", "under", "there", "here", "much", "many", "know",
  "knows", "use", "used", "uses", "using", "work", "works", "worked", "working", "project", "projects", "show", "tell",
  "give", "get", "got", "make", "made", "also", "really", "ever", "just", "like", "want", "need", "please", "thanks",
]);

const tokenize = (q: string): string[] =>
  q
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[-.]+|[-.]+$/g, ""))
    .filter((t) => t.length > 1 && !STOP.has(t));

/**
 * Words visitors use that the project data spells another way. "Android apps?" should
 * find the React Native work, and "function calling" the agent with tool use.
 */
const ALIASES: [RegExp, string[]][] = [
  [/\b(android|ios|iphone|mobile apps?|app store|play store)\b/, ["react native", "mobile"]],
  [/\b(function|tool)[- ]calling\b/, ["tool"]],
];
const aliasTokens = (q: string): string[] => ALIASES.flatMap(([re, add]) => (re.test(q) ? add : []));

/** Substring match, but only on a word boundary — so "go" doesn't match "Django". */
const hits = (haystack: string, token: string): boolean => {
  const i = haystack.indexOf(token);
  if (i === -1) return false;
  const before = i === 0 ? " " : haystack[i - 1];
  return !/[a-z0-9]/.test(before);
};

/**
 * Weights are ordered by how much each field actually narrows things down. A group
 * ("Voice · Audio") scores lowest on purpose: it's shared by every member, so it
 * says which *area* was asked about and nothing about which project answers it.
 * Left higher, it buried the flagship work under whichever minor project happened
 * to repeat the word most.
 */
function scoreProject(p: Project, tokens: string[]): number {
  const title = p.title.toLowerCase();
  const tech = p.tech.join(" ").toLowerCase();
  const category = p.category.toLowerCase();
  const group = p.group.toLowerCase();
  const desc = p.desc.toLowerCase();

  let score = 0;
  for (const t of tokens) {
    if (hits(title, t)) score += 5;
    if (hits(tech, t)) score += 4;
    if (hits(category, t)) score += 3;
    if (hits(desc, t)) score += 2;
    if (hits(group, t)) score += 1;
  }
  // This is a portfolio: among comparable matches, lead with the showcased work.
  if (score > 0 && p.featured) score += 3;
  return score;
}

/** A title or tech hit — real evidence, as opposed to a passing word in a blurb. */
const STRONG_MATCH = 4;

const list = (items: string[]): string =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * Built from structured fields rather than the About prose, which is written in
 * Harshan's own first person ("I'm a full-stack engineer…") for the page. The
 * assistant speaks *about* him, so quoting that copy makes it impersonate him.
 */
function thirdPersonSummary(): string {
  const [yrs, platforms, mentored] = about.stats;
  return `${site.name} is a ${site.role} in ${site.location.split(" · ")[0]} — around ${yrs.value} years shipping, ${platforms.value}${platforms.suffix} ${platforms.label.toLowerCase()}, ${mentored.value}${mentored.suffix} ${mentored.label.toLowerCase()}. ${about.note}`;
}

/**
 * Intent phrases match whole words only. Plain `includes` fired "roi" inside "android",
 * "call" inside "specifically" and "based" inside "LLM-based" (persona review, round 3).
 * A phrase may take a plural "s"; a trailing "*" marks a stem ("relocat*" → relocating).
 * A hyphen on the left counts as part of the word, so "LLM-based" isn't "based".
 */
const phraseCache = new Map<string, RegExp>();
const phraseRe = (w: string): RegExp => {
  let re = phraseCache.get(w);
  if (!re) {
    const stem = w.endsWith("*");
    const body = (stem ? w.slice(0, -1) : w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    re = new RegExp(`(?<![\\p{L}\\p{N}-])${body}${stem ? "" : "s?(?![\\p{L}\\p{N}])"}`, "u");
    phraseCache.set(w, re);
  }
  return re;
};
const any = (q: string, words: string[]): boolean => words.some((w) => phraseRe(w).test(q));

export function localAnswer(question: string): LocalAnswer {
  const q = question.toLowerCase();
  const tokens = [...tokenize(question), ...aliasTokens(q)];
  const current = experience.items.find((e) => e.current);

  // Rank first: "what's his experience with Kafka?" is a Kafka question, and a
  // generic intent word must not outrank a concrete tech hit sitting right beside it.
  const ranked = projects
    .map((p) => ({ p, score: scoreProject(p, tokens) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || (b.p.featured ? 1 : 0) - (a.p.featured ? 1 : 0))
    .slice(0, 3);
  const strong = ranked.length > 0 && ranked[0].score >= STRONG_MATCH;

  // --- Intent shortcuts. These two win outright: their trigger words appear
  //     nowhere in the project data, so they can't be shadowing a real match. ---
  // Freelance before generic contact: "can I hire him for a project?" is a project enquiry.
  if (any(q, ["freelanc*", "contract work", "contractor", "consult*", "side project", "outsourc*", "build an app", "build a website", "build us", "build me", "for my company", "for my startup", "for our company", "take on projects", "client project", "agency", "agencies"])) {
    const offers = services.hire.offers.map((o) => (o.title.startsWith("AI") ? o.title : o.title.toLowerCase()));
    return {
      text: `Yes. He takes on freelance and client projects: ${list(offers)}. Bring the requirement: he'll talk it through over coffee or a call, propose a solution, then build it. Email ${site.email} to start.`,
      projectIds: [],
      action: { kind: "scroll_to", value: "services" },
    };
  }

  if (any(q, ["email", "contact", "reach", "get in touch", "hire", "available", "availability", "interview", "call"])) {
    return {
      text: `The fastest route is email — ${site.email}. He's open to senior full-stack and AI engineering roles and to freelance projects, and the contact form at the bottom of this page reaches the same inbox.`,
      projectIds: [],
      action: { kind: "scroll_to", value: "contact" },
    };
  }

  if (any(q, ["resume", "résumé", "cv", "pdf", "download"])) {
    return { text: `His résumé is at ${site.url}${site.resume}, and the Experience section below covers the same ground.`, projectIds: [], action: { kind: "scroll_to", value: "experience" } };
  }

  if (any(q, ["job description", "jd", "job post", "job spec", "role requirements", "match this role", "fit this role"])) {
    return { text: `Paste the description into JD Match at ${site.url}/match. It checks every skill the role names against his projects and roles, and lists the gaps plainly, all in your browser.`, projectIds: [], action: null };
  }

  // Education and location: their trigger words appear nowhere in the project data either.
  // Both were gaps the eval set found (evals/ask-cases.json: education, location).
  if (any(q, ["study", "studies", "studied", "education", "degree", "college", "university", "qualification", "mca", "graduat*"])) {
    const edu = experience.items.find((i) => /\b(MCA|BCA|B\.?Tech|M\.?Tech|Master|Bachelor)\b/i.test(i.role));
    if (edu) {
      return { text: `${edu.role} from ${edu.org} (${edu.period}). ${edu.desc.split(". ")[0]}.`, projectIds: [], action: { kind: "scroll_to", value: "experience" } };
    }
  }

  if (any(q, ["based", "location", "located", "where is he", "where does he live", "city", "relocat*", "remote", "time zone", "timezone"])) {
    return { text: `He's based in ${site.location.replace(/ · Remote$/, "")}, and open to remote work. Email ${site.email} to talk about location.`, projectIds: [], action: { kind: "scroll_to", value: "contact" } };
  }

  // Production / metrics questions. The site publishes no production figures, so say
  // that first. Answering with the closest side projects and no caveat passed them off
  // as production proof (persona review, 2026-12-07). Matches still come back, labelled.
  if (any(q, ["production", "in prod", "numbers", "kpi", "benchmark", "measured", "measurement", "impact", "outcome", "revenue", "roi", "uptime", "how many users", "real users", "at scale"])) {
    const remit = current ? current.desc.split(". ")[0].replace(/^./, (c) => c.toLowerCase()) : "";
    const text = [
      "This site doesn't publish production metrics.",
      current ? `His production AI work is at ${current.org}, where as ${current.role} he builds ${remit.replace(/^build and ship /, "")}. That's employer work, so no figures for it are published here.` : "",
      ranked.length === 1 ? `The closest project on this page is ${ranked[0].p.title}. Its write-up is design notes, not production measurements.` : "",
      ranked.length > 1 ? `The closest projects on this page are ${list(ranked.map((r) => r.p.title))}. Their write-ups are design notes, not production measurements.` : "",
      `The one thing measured in public is this assistant: every eval run is at ${site.url}/evals. For anything else, email ${site.email}.`,
    ]
      .filter(Boolean)
      .join(" ");
    return { text, projectIds: ranked.map((r) => r.p.id), action: null };
  }

  // Fit / suitability: lay out the evidence from structured data; never pass the verdict
  // itself (that judgement belongs to the person hiring).
  if (any(q, ["fit for", "a fit", "good fit", "suitable", "qualified", "right for", "why should", "senior"])) {
    const ai = projects.filter((p) => p.featured && (p.group === "AI · Agents" || p.group === "Voice · Audio")).slice(0, 4);
    const remit = current ? current.desc.split(". ")[0].replace(/^./, (c) => c.toLowerCase()) : "";
    const text = [
      `The evidence on this page: ${site.name} is a ${site.role} with ${about.stats[0].value} years of experience.`,
      current ? `As ${current.role} at ${current.org} (${current.period}), the remit is to ${remit}.` : "",
      ai.length ? `On the open-source side, the AI and voice work includes ${list(ai.map((p) => p.title))}.` : "",
      `Whether that fits depends on the role. The fastest way to check is to email him at ${site.email}.`,
    ]
      .filter(Boolean)
      .join(" ");
    return { text, projectIds: ai.map((p) => p.id), action: { kind: "filter_work", value: "AI · Agents" } };
  }

  // --- These two are generic enough to shadow a real match ("tell me about his
  //     Kafka work", "experience with LangGraph?"), so they only apply when the
  //     question named nothing concrete. ---
  if (!strong && any(q, ["who is", "about him", "background", "summary", "introduce", "tell me about"])) {
    return { text: thirdPersonSummary(), projectIds: [], action: { kind: "scroll_to", value: "about" } };
  }

  if (!strong && any(q, ["years", "how long", "experience", "seniority", "currently", "where does he work", "work now", "works now", "working now", "work at", "current role", "current job", "employer", "company"])) {
    const text = current
      ? `He's been shipping for about ${about.stats[0].value} years and is currently ${current.role} at ${current.org} (${current.period}). Before that: ${experience.items[1].role} at ${experience.items[1].org}.`
      : thirdPersonSummary();
    return { text, projectIds: [], action: { kind: "scroll_to", value: "experience" } };
  }

  if (ranked.length === 0) {
    return {
      text: `I don't have anything on that. For anything beyond what's on this page, email him at ${site.email}.`,
      projectIds: [],
      action: null,
    };
  }

  const top = ranked[0].p;
  const names = ranked.map((r) => r.p.title);
  const groups = Array.from(new Set(ranked.map((r) => r.p.group)));

  const text =
    ranked.length === 1
      ? `Closest match is ${top.title} — ${top.desc} Built with ${list(top.tech)}.`
      : `${list(names)} are the closest matches. ${top.title} is the strongest: ${top.desc}`;

  return {
    text,
    projectIds: ranked.map((r) => r.p.id),
    // One clear match → open it. Several in one area → filter the grid to that area.
    action: ranked.length === 1 ? { kind: "open_project", value: top.id } : groups.length === 1 ? { kind: "filter_work", value: groups[0] } : { kind: "scroll_to", value: "work" },
  };
}
