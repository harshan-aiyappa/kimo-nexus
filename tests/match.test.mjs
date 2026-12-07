import { test } from "node:test";
import assert from "node:assert/strict";
import { matchJD } from "../src/lib/match/match.ts";

const JD = `Senior AI Engineer (5+ years). You will build RAG systems and AI agents with LangGraph,
ship Python/FastAPI services and React/Next.js frontends, run Kafka pipelines, and deploy on
Kubernetes with Terraform on AWS. Experience with PyTorch fine-tuning and Spark is a plus.
We expect you to go live quickly, express ideas clearly, and mentor juniors.`;

test("finds the asked-for terms and separates evidence from gaps", () => {
  const r = matchJD(JD);
  const names = (xs) => xs.map((x) => x.term);
  for (const want of ["RAG", "AI agents", "LangGraph", "Python", "FastAPI", "React", "Next.js", "Kafka", "Mentoring"]) {
    assert.ok(names(r.matched).includes(want), `expected match: ${want}`);
  }
  for (const want of ["Terraform", "PyTorch", "Fine-tuning", "Spark"]) {
    assert.ok(names(r.gaps).includes(want), `expected gap: ${want}`);
  }
});

test("everyday words don't become tech terms", () => {
  const all = [...matchJD(JD).matched, ...matchJD(JD).gaps].map((x) => x.term);
  assert.ok(!all.includes("Go"), "'go live' is not Go");
  assert.ok(!all.includes("Express"), "'express ideas' is not Express");
});

test("a skill that is only listed is weaker than project evidence", () => {
  const ci = matchJD(`${JD} You own the CI/CD pipeline.`).matched.find((m) => m.term === "CI/CD");
  assert.equal(ci?.strength, "listed");
  const kafka = matchJD(JD).matched.find((m) => m.term === "Kafka");
  assert.equal(kafka?.strength, "strong");
  assert.ok(kafka.evidence.some((e) => e.kind === "project" && e.label === "DataQuarantine"));
});

test("years requirement is read and compared", () => {
  assert.equal(matchJD(JD).years.required, 5);
  assert.equal(matchJD(JD).years.meets, true);
  assert.equal(matchJD("Needs 8-10 years of Java.").years.meets, false);
  assert.equal(matchJD("Python developer").years.required, null);
});

test("score is a percentage and 0 when nothing recognisable is asked", () => {
  const s = matchJD(JD).score;
  assert.ok(s > 0 && s < 100, String(s));
  assert.equal(matchJD("We value kindness and curiosity.").score, 0);
});

test("hyphenated descriptions still count as evidence", () => {
  const ev = matchJD("Experience with event sourcing.").matched.find((m) => m.term === "Event-driven architecture");
  const labels = ev.evidence.map((e) => e.label);
  assert.ok(labels.includes("ChronicleLedger") && labels.includes("EventReplay"), labels.join(", "));
});

// Round-3 review: "RAG" found only the Lingotran role, never DocMind AI, whose category is RAG.
test("a project's category counts as evidence", () => {
  const r = matchJD("We need someone who has built RAG systems.");
  const rag = r.matched.find((m) => m.term === "RAG");
  assert.ok(rag, JSON.stringify(r));
  assert.ok(rag.evidence.some((e) => e.kind === "project" && e.label === "DocMind AI"), JSON.stringify(rag.evidence));
});

// Kubernetes was listed with no project behind it and came off the site (2026-12-07):
// a JD that asks for it must show it as a gap, not as a listed skill.
test("Kubernetes and AWS are gaps, not claimed skills", () => {
  const r = matchJD(JD);
  for (const term of ["Kubernetes", "AWS"]) {
    assert.ok(r.gaps.some((g) => g.term === term), `${term} should be a gap: ${JSON.stringify(r.gaps)}`);
    assert.ok(!r.matched.some((m) => m.term === term), `${term} should not be matched`);
  }
});
