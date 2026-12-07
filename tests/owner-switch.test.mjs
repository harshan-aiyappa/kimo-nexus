import { test } from "node:test";
import assert from "node:assert/strict";
import { ownerSwitch } from "../src/lib/owner-switch.ts";

test("owner switch: exact values", () => {
  assert.equal(ownerSwitch("1"), "out");
  assert.equal(ownerSwitch("0"), "in");
});

test("owner switch: copy-paste debris still works (live failure, 7 Dec: ?me=1`)", () => {
  for (const v of ["1`", "`1`", "1.", "1)", "'1'", '"1"', " 1 "]) assert.equal(ownerSwitch(v), "out", v);
  for (const v of ["0`", "0.", "(0)"]) assert.equal(ownerSwitch(v), "in", v);
});

test("owner switch: absent or meaningless values do nothing", () => {
  for (const v of [null, "", "yes", "true", "10", "11", "2"]) assert.equal(ownerSwitch(v), null, String(v));
});
