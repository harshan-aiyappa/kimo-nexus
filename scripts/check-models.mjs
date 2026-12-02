#!/usr/bin/env node
// Verify every model in the assistant's fallback chain is still live AND free on OpenRouter.
// Free slugs get retired or turned paid without notice; a dead head model silently drops the
// live assistant to local mode. Public endpoint, no key needed. Exit 1 if any slug is dead.
// Runs nightly in .github/workflows/model-health.yml, which opens an issue on failure.
//   npm run check:models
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
  // /api/ask sends reasoning { effort: "none" }; a model with mandatory reasoning rejects it.
  const reasoningForced = m?.reasoning?.mandatory === true;
  const ok = free && !reasoningForced;
  if (!ok) dead++;
  const why = !m ? " (retired)" : !free ? " (no longer free)" : reasoningForced ? " (reasoning now mandatory)" : "";
  console.log(`${ok ? "LIVE" : "DEAD"}  ${id}${why}`);
}
if (dead) {
  const alts = [...live.values()]
    .filter((m) => m.id.endsWith(":free") && m.reasoning?.mandatory !== true)
    .map((m) => m.id)
    .slice(0, 12);
  console.log(`\n${dead} dead. Live free models right now:\n  ${alts.join("\n  ")}`);
  process.exit(1);
}
console.log("\nChain OK.");
