import { test } from "node:test";
import assert from "node:assert/strict";
import { localAnswer } from "../src/lib/assistant/localAnswer.ts";

// The persona review's exact question: it used to come back as three side projects with no caveat.
test("production / metrics questions lead with the fact that no production figures are published", () => {
  const r = localAnswer("What has he shipped to production with LLMs, and what numbers back it up?");
  assert.match(r.text, /^This site doesn't publish production metrics\./);
  assert.match(r.text, /design notes, not production measurements/i);
  assert.match(r.text, /\/evals/);
});

test("metrics answers never invent a figure", () => {
  for (const q of ["How much revenue did DataQuarantine save?", "What impact did his RAG work have?", "Any uptime numbers for VoxForge?"]) {
    const { text } = localAnswer(q);
    assert.doesNotMatch(text, /[$₹€£]\s?\d|\d+(\.\d+)?\s?%|\b\d+\s?(k|m|million|lakh|crore)\b/i, q);
  }
});

test("matched projects still come back, labelled as design notes", () => {
  const r = localAnswer("Has he run Kafka in production?");
  assert.ok(r.projectIds.length > 0);
  assert.match(r.text, /closest projects? on this page/);
  assert.match(r.text, /design notes, not production measurements/i);
});

test("plain tech questions are unchanged", () => {
  const r = localAnswer("What did Harshan build with Kafka?");
  assert.doesNotMatch(r.text, /production metrics/);
  assert.ok(r.projectIds.length > 0);
});
