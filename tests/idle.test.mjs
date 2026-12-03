import { test } from "node:test";
import assert from "node:assert/strict";
import { readOrIdle, IDLE } from "../src/lib/assistant/idle.ts";

test("idle: a read that arrives in time wins", async () => {
  assert.deepEqual(await readOrIdle(Promise.resolve({ done: false, value: 1 }), 50), { done: false, value: 1 });
});

test("idle: a stalled read resolves to IDLE after the window", async () => {
  const started = Date.now();
  assert.equal(await readOrIdle(new Promise(() => {}), 40), IDLE);
  assert.ok(Date.now() - started >= 35);
});

test("idle: a rejected read still rejects (stream errors aren't swallowed)", async () => {
  await assert.rejects(readOrIdle(Promise.reject(new Error("boom")), 50), /boom/);
});
