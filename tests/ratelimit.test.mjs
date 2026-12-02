// Run: npm test  (Node 24 strips TypeScript types natively; no test framework needed)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createLimiter,
  MemoryStore,
  FailoverStore,
  IP_BURST,
  IP_WINDOW_SEC,
} from "../src/lib/assistant/ratelimit.ts";

const T0 = Date.parse("2026-12-02T10:00:00Z");

test("a visitor gets a burst, then is throttled until the window ends", async () => {
  const lim = createLimiter(new MemoryStore(() => T0), 100);
  for (let i = 0; i < IP_BURST; i++) assert.equal((await lim.take("1.1.1.1", T0)).ok, true);
  const v = await lim.take("1.1.1.1", T0);
  assert.equal(v.ok, false);
  assert.equal(v.reason, "throttled");
  assert.ok(v.retryAfterSec >= 1 && v.retryAfterSec <= IP_WINDOW_SEC);
  // another visitor is unaffected
  assert.equal((await lim.take("2.2.2.2", T0)).ok, true);
});

test("the daily budget is shared across visitors and stops at the cap", async () => {
  const lim = createLimiter(new MemoryStore(() => T0), 3);
  assert.deepEqual(await lim.take("a", T0), { ok: true, remaining: 2 });
  assert.deepEqual(await lim.take("b", T0), { ok: true, remaining: 1 });
  assert.deepEqual(await lim.take("c", T0), { ok: true, remaining: 0 });
  assert.deepEqual(await lim.take("d", T0), { ok: false, reason: "budget", remaining: 0 });
  assert.equal(lim.remainingToday(), 0);
});

test("over-budget attempts don't inflate the counter, so one refund frees one slot", async () => {
  const lim = createLimiter(new MemoryStore(() => T0), 1);
  await lim.take("a", T0);
  for (const ip of ["b", "c", "d"]) assert.equal((await lim.take(ip, T0)).ok, false);
  await lim.refund(T0);
  assert.equal((await lim.take("e", T0)).ok, true);
});

test("the budget resets at UTC midnight", async () => {
  let now = Date.parse("2026-12-02T23:59:00Z");
  const lim = createLimiter(new MemoryStore(() => now), 1);
  assert.equal((await lim.take("a", now)).ok, true);
  assert.equal((await lim.take("b", now)).ok, false);
  now = Date.parse("2026-12-03T00:01:00Z");
  assert.equal((await lim.take("c", now)).ok, true);
});

test("a shared store limits across instances; separate memory stores do not", async () => {
  const shared = new MemoryStore(() => T0); // stands in for Redis
  const instA = createLimiter(shared, 2);
  const instB = createLimiter(shared, 2);
  assert.equal((await instA.take("x", T0)).ok, true);
  assert.equal((await instB.take("y", T0)).ok, true);
  assert.equal((await instA.take("z", T0)).ok, false, "third request over the shared budget");
});

test("when Redis fails, limits still apply from memory", async () => {
  const broken = {
    incr: async () => { throw new Error("timeout"); },
    decr: async () => { throw new Error("timeout"); },
  };
  const origError = console.error;
  console.error = () => {};
  try {
    const lim = createLimiter(new FailoverStore(broken, new MemoryStore(() => T0)), 1);
    assert.equal((await lim.take("a", T0)).ok, true);
    assert.equal((await lim.take("b", T0)).ok, false);
  } finally {
    console.error = origError;
  }
});

test("raw IPs never appear in store keys", async () => {
  const keys = [];
  const spy = { incr: async (k) => (keys.push(k), 1), decr: async () => 0 };
  await createLimiter(spy, 10).take("203.0.113.7", T0);
  assert.ok(keys.every((k) => !k.includes("203.0.113.7")), keys.join(", "));
});
