#!/usr/bin/env node
/**
 * Palette guard: the site is black, grey and white plus one accent (docs/design/REVAMP_2027.md
 * §Tokens, docs/decisions/0003-accent-palettes.md). Scans src/ for colour literals (hex, rgb[a],
 * hsl[a], oklch, color(display-p3 …)) and fails if any of them carries hue, except between the
 * `palette:start` / `palette:end` markers in globals.css, where the accent hues are defined.
 * Greys (R = G = B, zero saturation or chroma) pass. Also requires the stylesheet to override
 * browser autofill colours, which no literal would reveal.
 *
 *   node scripts/check-palette.mjs        # exit 1 and list offenders if any colour has hue
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url)); // decodes spaces in the path
const EXT = /\.(css|ts|tsx|mjs|js)$/;
const TOLERANCE = 2; // max channel spread (0-255) still treated as grey, for rounding

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (EXT.test(name)) yield p;
  }
}

const spread = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
const num = (s) => (s.trim().endsWith("%") ? (parseFloat(s) / 100) * 255 : parseFloat(s));

const CHECKS = [
  {
    // hex: #rgb, #rgba, #rrggbb, #rrggbbaa — not an id/anchor (must not be followed by a word char)
    re: /(?<![\w&/])#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])/g,
    hue: ([, h]) => {
      const full = h.length <= 4 ? [...h.slice(0, 3)].map((c) => c + c).join("") : h.slice(0, 6);
      const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
      return spread(r, g, b) > TOLERANCE;
    },
  },
  {
    re: /rgba?\(\s*([\d.%]+)[\s,]+([\d.%]+)[\s,]+([\d.%]+)/g,
    hue: ([, r, g, b]) => spread(num(r), num(g), num(b)) > TOLERANCE,
  },
  { re: /hsla?\(\s*[\d.]+(?:deg)?[\s,]+([\d.]+)%/g, hue: ([, s]) => parseFloat(s) > 0 },
  { re: /oklch\(\s*[\d.%]+\s+([\d.]+)/g, hue: ([, c]) => parseFloat(c) > 0.005 },
  {
    re: /color\(\s*display-p3\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/g,
    hue: ([, r, g, b]) => spread(r * 255, g * 255, b * 255) > TOLERANCE,
  },
];

const offenders = [];
let scanned = 0;
let paletteLines = 0;
for (const file of walk(join(ROOT, "src"))) {
  scanned++;
  let inPalette = false;
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (line.includes("palette:start")) inPalette = true;
      if (line.includes("palette:end")) inPalette = false;
      if (inPalette) return void paletteLines++;
      for (const { re, hue } of CHECKS) {
        for (const m of line.matchAll(re)) {
          if (hue(m)) offenders.push(`${relative(ROOT, file)}:${i + 1}  ${m[0]}`);
        }
      }
    });
}

// Colour the browser paints itself never appears as a literal: autofilled fields turn pale
// blue/yellow unless the stylesheet overrides them.
const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
if (!css.includes(":-webkit-autofill")) offenders.push("src/app/globals.css  missing a :-webkit-autofill override (browsers paint autofilled fields blue)");

if (!paletteLines) offenders.push("src/app/globals.css  missing the palette:start / palette:end block");

if (offenders.length) {
  console.error(`Palette check failed: ${offenders.length} colour(s) with hue outside the palette block (the accent hues live only there):\n`);
  for (const o of offenders) console.error(`  ${o}`);
  process.exit(1);
}
console.log(`Palette OK: ${scanned} files in src/, every colour literal outside the palette block is a grey.`);
