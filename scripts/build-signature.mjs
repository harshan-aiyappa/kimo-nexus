// Generates the footer signature: "Harshan" written as one pen line, stroke by stroke.
//
//   node scripts/build-signature.mjs [clear|balanced|scribble] > src/components/ui/signaturePaths.ts
//
// The gestures come from how Harshan signs, but nothing is traced from his signature:
// - the H is two tall slanted downstrokes, the right one longer, each with a flick;
// - "arshan" is connected script, squeezed and stretched per variant (clear → scribble), so it
//   reads anywhere from plainly legible to a loopy scribble you can still read;
// - the last letter runs into an arc that rises and hooks back, then a small accent tick;
// - a long line, drawn last and fast, is both the H's crossbar and the line the letters stand on,
//   and trails off to the right as the pen lifts.
//
// Letterforms for "arshan" come from EMS Allure (single-stroke version of Allura by Rob Leuschke,
// TypeSETit; SVG conversion by Sheldon B. Michaels and Windell H. Oskay), SIL Open Font License 1.1.

const VARIANTS = {
  clear: { sx: 0.25, sy: 0.25, asc: 1.0, slant: 0.0 },
  balanced: { sx: 0.2, sy: 0.32, asc: 1.3, slant: 0.14 },
  scribble: { sx: 0.16, sy: 0.36, asc: 1.35, slant: 0.24 },
};
const VARIANT = process.argv[2] ?? "balanced";
const V = VARIANTS[VARIANT];
if (!V) throw new Error(`unknown variant ${VARIANT}`);

const B = 250; // the line the letters stand on
const PEN = 6;
const XH = 356; // x-height in font units

// EMS Allure glyphs (font units, y up). `a` is stored exit-first; it's reversed below so the pen
// goes round the bowl and down the stem the way a hand writes it.
const GLYPHS = {
  a: { adv: 526, d: "M 495 183 L 457 132 L 406 78.8 L 331 31.5 L 271 18.9 L 243 63 L 255 142 L 296 274 L 277 243 L 176 145 L 69.3 56.7 L -18.9 18.9 L -63 66.1 L -56.7 154 L 34.6 261 L 148 331 L 230 356 L 312 356 L 324 343", reverse: true },
  r: { adv: 369, d: "M -31.5 183 L 34.6 287 L 154 463 L 47.2 391 L 47.2 365 L 59.9 356 L 258 353 L 145 214 L 81.9 101 L 97.6 22 L 186 28.4 L 296 132 L 337 183" },
  s: { adv: 302, d: "M -31.5 183 L 9.45 217 L 34.6 261 L 66.1 328 L 117 394 L 249 447 L 293 454 L 343 444 L 350 413 L 343 381 L 328 365 M 53.5 274 L 72.5 233 L 161 183 L 198 135 L 195 88.2 L 151 34.6 L 78.8 -6.3 L 31.5 -28.4 L -25.2 -31.5 L -34.6 -18.9 L -34.6 15.8 L -15.8 34.6" },
  h: { adv: 561, d: "M -31.5 183 L 113 315 L 343 482 L 447 605 L 469 702 L 394 718 L 324 662 L 255 586 L 180 457 L 101 309 L 12.6 31.5 L 110 148 L 192 252 L 287 315 L 328 334 L 350 312 L 340 261 L 290 183 L 261 75.6 L 284 18.9 L 350 18.9 L 413 63 L 482 129 L 529 183" },
  n: { adv: 580, d: "M 148 328 L 41 25.2 L 183 186 L 271 280 L 334 318 L 381 337 L 394 312 L 331 195 L 290 101 L 293 47.2 L 328 15.8 L 387 25.2 L 450 69.3 L 513 132 L 548 183" },
};

const subpaths = (d) =>
  d
    .split("M")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.split("L").map((p) => p.trim().split(/\s+/).map(Number)));

// Font units → view units: scale, stretch the parts above the x-height (taller loops), slant.
function place(x0, [fx, fy]) {
  const h = fy > XH ? XH + (fy - XH) * V.asc : fy;
  const y = B - h * V.sy;
  return [x0 + fx * V.sx + (B - y) * V.slant, y];
}

function word(text, x0) {
  const runs = [];
  let x = x0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    for (let sp of subpaths(g.d)) {
      if (g.reverse) sp = sp.reverse();
      runs.push(sp.map((p) => place(x, p)));
    }
    x += g.adv * V.sx;
  }
  // Glue runs whose ends meet (the pen doesn't lift between connected letters).
  const out = [runs[0]];
  for (const r of runs.slice(1)) {
    const last = out[out.length - 1];
    const gap = Math.hypot(r[0][0] - last.at(-1)[0], r[0][1] - last.at(-1)[1]);
    if (gap < 4) last.push(...r.slice(1));
    else out.push(r);
  }
  return out;
}

// ---- smoothing: split at sharp turns, Catmull-Rom (tangents scaled per segment) between ----
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const unit = (x, y) => {
  const n = Math.hypot(x, y) || 1;
  return [x / n, y / n];
};
function turn(a, b, c) {
  const u = unit(b[0] - a[0], b[1] - a[1]);
  const v = unit(c[0] - b[0], c[1] - b[1]);
  return (Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) * 180) / Math.PI;
}
function curve(pts) {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const span = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3;
    const t1 = unit(p2[0] - p0[0], p2[1] - p0[1]);
    const t2 = unit(p3[0] - p1[0], p3[1] - p1[1]);
    d += `C${f1(p1[0] + t1[0] * span)} ${f1(p1[1] + t1[1] * span)} ${f1(p2[0] - t2[0] * span)} ${f1(p2[1] - t2[1] * span)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}
// Resample a run evenly and Gaussian-smooth it, so the font's straight polyline segments become
// round ink curves. Ends stay pinned.
function smoothRun(run, step = 2.5, sigma = 2.4) {
  const cum = [0];
  for (let i = 1; i < run.length; i++) cum.push(cum[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
  const total = cum.at(-1);
  if (total < step * 4) return run;
  const n = Math.max(4, Math.round(total / step));
  const even = [];
  for (let k = 0, j = 0; k <= n; k++) {
    const at = (total * k) / n;
    while (j < cum.length - 2 && cum[j + 1] < at) j++;
    const f = (at - cum[j]) / (cum[j + 1] - cum[j] || 1);
    even.push([run[j][0] + (run[j + 1][0] - run[j][0]) * f, run[j][1] + (run[j + 1][1] - run[j][1]) * f]);
  }
  const r = Math.ceil(sigma * 3);
  const w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const out = even.map((_, i) => {
    let x = 0, y = 0, ws = 0;
    for (let k = -r; k <= r; k++) {
      const p = even[Math.min(even.length - 1, Math.max(0, i + k))];
      x += p[0] * w[k + r];
      y += p[1] * w[k + r];
      ws += w[k + r];
    }
    return [x / ws, y / ws];
  });
  out[0] = run[0];
  out[out.length - 1] = run.at(-1);
  // Keep every third point for the curve fit (about one per 7.5 units), plus the last.
  return out.filter((_, i) => i % 3 === 0 || i === out.length - 1);
}

// Split only at real cusps (the pen reverses, like the top of the r), smooth everything between.
function toPath(pts, cusp = 128) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  let run = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    run.push(pts[i]);
    if (i < pts.length - 1 && turn(pts[i - 1], pts[i], pts[i + 1]) > cusp) {
      d += curve(smoothRun(run));
      run = [pts[i]];
    }
  }
  return d + curve(smoothRun(run));
}
const length = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

// ---- the strokes, in pen order ----
const X0 = 156; // where "arshan" starts, just right of the H
const letters = word("arshan", X0);
const E = letters.at(-1).at(-1); // exit of the final n
const rise = E[1] - 40; // how far the arc climbs
const strokes = [
  // The H: two downstrokes, each turning up at the bottom in a small rounded hook (left one to
  // the left, right one to the right, as in his sign).
  { kind: "stem", pts: [[78, 92], [76, 160], [72, 250], [67, 330], [64, 358], [60, 368], [54, 366], [50, 356]], speed: 1700 },
  { kind: "stem", pts: [[126, 60], [124, 150], [119, 270], [114, 360], [112, 392], [114, 402], [120, 400], [126, 390]], speed: 1900, gap: 110 },
  ...letters.map((pts, i) => ({ kind: "word", pts, speed: 1900, gap: i === 0 ? 140 : 50 })),
  // The arc out of the last letter: a shallow dip, up and over, hooking back down.
  {
    kind: "arc",
    pts: [E, [E[0] + 26, E[1] + 12], [E[0] + 60, E[1] - 10], [E[0] + 92, E[1] - rise * 0.55], [E[0] + 122, E[1] - rise * 0.9], [E[0] + 150, E[1] - rise], [E[0] + 166, E[1] - rise * 0.88], [E[0] + 164, E[1] - rise * 0.66]],
    speed: 2200,
    gap: 0,
  },
  { kind: "tick", pts: [[E[0] + 178, E[1] - rise * 0.5], [E[0] + 189, E[1] - rise * 0.58]], sharp: true, speed: 400, gap: 100 },
];
const right = E[0] + 210;
// The line: through the H as its crossbar, under the letters, trailing off to the right.
strokes.push({ kind: "base", pts: [[24, B + 2], [Math.round(right * 0.3), B], [Math.round(right * 0.6), B + 4], [right - 60, B + 12], [right, B + 22]], speed: 2600, gap: 120 });

// Fit the frame to the drawing: tall loops can rise above the H, so shift everything down.
const ys = strokes.flatMap((s) => s.pts.map((p) => p[1]));
const dy = Math.max(0, 16 - Math.min(...ys));
for (const s of strokes) s.pts = s.pts.map(([x, y]) => [x, y + dy]);

let t = 0;
const out = strokes.map((s) => {
  t += s.gap ?? 0;
  const dur = Math.max(140, Math.round((length(s.pts) / s.speed) * 1000));
  const d = s.sharp ? `M${s.pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join("L")}` : toPath(s.pts);
  const row = { d, at: Math.round(t), dur, kind: s.kind };
  t += dur;
  return row;
});

const W = Math.round(right + 20);
const H = Math.round(Math.max(...ys) + dy + 16);
const lines = [
  `// Generated by scripts/build-signature.mjs (variant "${VARIANT}"). Do not edit by hand.`,
  "// One pen line in drawing order; `at` and `dur` are in ms. Letterforms for \"arshan\" from EMS Allure",
  "// (Allura by Rob Leuschke, TypeSETit; single-stroke SVG by Sheldon B. Michaels, Windell H. Oskay), SIL OFL 1.1.",
  "",
  'export interface SignatureStroke { d: string; at: number; dur: number; kind: "stem" | "word" | "arc" | "tick" | "base" }',
  "",
  "export const SIGNATURE = {",
  `  viewBox: "0 0 ${W} ${H}",`,
  `  pen: ${PEN},`,
  `  fadeFrom: ${Math.round(right * 0.62)},`,
  `  total: ${Math.round(t)},`,
  "  strokes: [",
  ...out.map((s) => `    ${JSON.stringify(s)},`),
  "  ] as SignatureStroke[],",
  "};",
  "",
];
process.stdout.write(lines.join("\n"));
