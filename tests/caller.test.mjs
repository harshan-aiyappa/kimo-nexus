import { test } from "node:test";
import assert from "node:assert/strict";
import { callerOf } from "../src/lib/assistant/caller.ts";

const id = "0194f3a2-7c1e-7b3d-9a4f-2e8c5d6b1a90";

test("caller: the page with the PostHog SDK loaded is a site visitor", () => {
  assert.equal(callerOf({ aiSessionId: "c-123", posthogDistinctId: id, analyticsOptOut: false }), "site");
});

test("caller: no browser SDK id means a script, crawler or SDK-less page", () => {
  assert.equal(callerOf({ aiSessionId: null, posthogDistinctId: null, analyticsOptOut: false }), "api");
  assert.equal(callerOf({ aiSessionId: "c-123", posthogDistinctId: null, analyticsOptOut: false }), "api");
});

test("caller: the eval run is labelled eval, whatever else it sends", () => {
  assert.equal(callerOf({ aiSessionId: "eval-2026-12-07", posthogDistinctId: null, analyticsOptOut: false }), "eval");
  assert.equal(callerOf({ aiSessionId: "eval-x", posthogDistinctId: id, analyticsOptOut: true }), "eval");
});

test("caller: an opted-out browser is labelled opted_out even if it sends an id", () => {
  assert.equal(callerOf({ aiSessionId: "c-123", posthogDistinctId: null, analyticsOptOut: true }), "opted_out");
  assert.equal(callerOf({ aiSessionId: "c-123", posthogDistinctId: id, analyticsOptOut: true }), "opted_out");
});

test("caller: 'eval' must be a prefix, not anywhere in the session id", () => {
  assert.equal(callerOf({ aiSessionId: "my-eval-1", posthogDistinctId: id, analyticsOptOut: false }), "site");
});
