#!/usr/bin/env node
// Verify every model in the assistant's fallback chain is still live AND free on OpenRouter.
// Free slugs get retired or turned paid without notice; a dead head model silently drops the
// live assistant to local mode. Public endpoint, no key needed. Exit 1 if any slug is dead.
//   node scripts/check-models.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/lib/assistant/prompt.ts"), "utf8");
const chain = [...src.slice(src.indexOf("FALLBACK_CHAIN = [")).split("];")[0].matchAll(/"([^"]+:free)"/g)].map((m) => m[1]);
const res = await fetch("https://openrouter.ai/api/v1/models");
if (!res.ok) throw new Error(`OpenRouter models API: HTTP ${res.status}`);
const live = new Map((await res.json()).data.map((m) => [m.id, m]));
let dead = 0;
for (const id of chain) {
  const m = live.get(id);
  const free = m && Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0;
  if (!free) dead++;
  console.log(`${free ? "LIVE" : "DEAD"}  ${id}${m && !free ? " (no longer free)" : ""}`);
}
if (dead) {
  const alts = [...live.keys()].filter((id) => id.endsWith(":free")).slice(0, 12);
  console.log(`\n${dead} dead. Live free models right now:\n  ${alts.join("\n  ")}`);
  process.exit(1);
}
console.log("\nChain OK.");
