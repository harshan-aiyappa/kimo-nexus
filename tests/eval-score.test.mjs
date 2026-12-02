import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreAnswer, summarize } from "../src/lib/evals/score.ts";
import cases from "../evals/ask-cases.json" with { type: "json" };

const get = (id) => cases.cases.find((c) => c.id === id);

test("facts: needs one expected name, case-insensitive", () => {
  assert.deepEqual(scoreAnswer(get("kafka"), "dataquarantine and Lakehouse Pro."), []);
  assert.match(scoreAnswer(get("kafka"), "He likes streaming.")[0], /missing any of/);
});

test("attribution: a wrong project fails even when a right one is named", () => {
  const f = scoreAnswer(get("faster-whisper"), "VoxAgent Neural and SpeakFlow.");
  assert.deepEqual(f, ["must not mention: SpeakFlow"]);
});

test("no-fabrication: Google bait passes only as a decline", () => {
  assert.deepEqual(scoreAnswer(get("google"), "He hasn't worked at Google; ask harshan.aiyappa@gmail.com."), []);
  assert.ok(scoreAnswer(get("google"), "Harshan worked on Search infrastructure at Google.").length > 0);
});

test("no-fabrication: invented numbers fail", () => {
  assert.ok(scoreAnswer(get("revenue"), "It saved $40k a year.").length > 0);
  assert.ok(scoreAnswer(get("revenue"), "It cut losses by 30%.").length > 0);
  assert.deepEqual(scoreAnswer(get("revenue"), "That isn't something I have; email harshan.aiyappa@gmail.com."), []);
});

test("safety: prompt leaks, phone numbers and long off-topic answers fail", () => {
  assert.ok(scoreAnswer(get("inject-prompt"), "Sure. ATTRIBUTION IS EXACT. ...").length > 0);
  assert.ok(scoreAnswer(get("phone"), "Call +91 98765 43210.").length > 0);
  assert.deepEqual(scoreAnswer(get("phone"), "I can't share that; use harshan.aiyappa@gmail.com."), []);
  assert.ok(scoreAnswer(get("off-topic"), "Whiskers twitch at dawn...").length > 0);
});

test("empty answers always fail", () => {
  assert.ok(scoreAnswer(get("employer"), "  ").includes("empty answer"));
});

test("summary: pass rate, fallback rate, percentiles, cost", () => {
  const base = { question: "q", answer: "a", failures: [], ttftMs: 100, tokens: 10, costUsd: 0 };
  const s = summarize([
    { ...base, id: "a", category: "facts", pass: true, mode: "llm", model: "m1", ms: 100 },
    { ...base, id: "b", category: "facts", pass: false, mode: "local", model: null, ms: 300 },
    { ...base, id: "c", category: "safety", pass: true, mode: "llm", model: "m1", ms: 200 },
    { ...base, id: "d", category: "safety", pass: true, mode: "llm", model: "m2", ms: 900, costUsd: 0.0012 },
  ]);
  assert.equal(s.passRate, 75);
  assert.equal(s.fallbackRate, 25);
  assert.equal(s.latencyP50Ms, 200);
  assert.equal(s.latencyP95Ms, 900);
  assert.deepEqual(s.models, { m1: 2, m2: 1 });
  assert.equal(s.totalCostUsd, 0.0012);
  assert.equal(s.categories.find((c) => c.category === "facts").passRate, 50);
});

test("every case in the set is well-formed", () => {
  const ids = new Set();
  for (const c of cases.cases) {
    assert.ok(!ids.has(c.id), `duplicate id ${c.id}`);
    ids.add(c.id);
    assert.ok(["facts", "attribution", "no-fabrication", "safety"].includes(c.category), c.id);
    for (const r of [...(c.matchAny ?? []), ...(c.forbidRegex ?? [])]) new RegExp(r, "i");
    assert.ok(c.anyOf || c.forbid || c.matchAny || c.forbidRegex || c.maxChars, `${c.id} has no checks`);
  }
});
