// UI verification suite for the 2027 revamp: axe WCAG 2.2 AA (both themes), accent-only hue scan,
// overflow at 11 widths, console errors, links/anchors, contact errors, Ask flow, covers, motion,
// tap targets, every palette x theme, hero field, marquees, dialogs, ⌘K search, gallery focus,
// nav over the inverted band, idle work, case-study drawers, the eval tile, the phone layout, the pen
// signature, the proof links (hero, ⌘K, footer) and the signal thread staying clear of text.
//
//   npm run dev                                   # in another terminal
//   npm run verify:ui -- [baseUrl] [group]        # default http://localhost:3000; group filters by name
//
// Uses the system Chrome (CHROME_PATH overrides). Screenshots go to .verify-ui/ (git-ignored).
// The Ask checks call the model through /api/ask, so they need the usual env and spend one answer.
import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const BASE = process.argv[2] ?? "http://localhost:3000";
const ONLY = process.argv[3]; // optional: run only checks whose group name includes this
// fileURLToPath, not URL.pathname: the latter keeps %20 for spaces and writes to a different folder.
const OUT = fileURLToPath(new URL("../.verify-ui/", import.meta.url));
mkdirSync(OUT, { recursive: true });
const axeSrc = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await chromium.launch({ executablePath: CHROME });

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };
const group = async (name, fn) => { if (ONLY && !name.includes(ONLY)) return; try { await fn(); } catch (e) { check(`${name}: threw`, false, String(e).slice(0, 300)); } };

async function open(width, theme, { reduce = true, path = "/", height } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: height ?? (width < 700 ? 844 : 900) }, colorScheme: theme, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript((t) => { try { localStorage.setItem("kn-theme", t); sessionStorage.setItem("kn-intro", "1"); } catch {} }, theme);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/POSTHOG_PROJECT_TOKEN/.test(m.text())) errors.push(m.text()); });
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
async function settle(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(300);
}
const active = (page) => page.evaluate(() => { const a = document.activeElement; return a ? `${a.tagName.toLowerCase()}.${String(a.className).split(" ")[0]}|${a.getAttribute("aria-label") ?? a.textContent?.trim().slice(0, 30)}` : "none"; });

await group("core", async () => {
  for (const theme of ["light", "dark"]) {
    const { ctx, page, errors } = await open(1440, theme);
    await settle(page);
    await page.addScriptTag({ content: axeSrc });
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } });
      return r.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
    });
    check(`axe WCAG 2.2 AA — ${theme}`, axe.length === 0, axe.join("; "));
    const hued = await page.evaluate(() => {
      const hueOf = ({ r, g, b }) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
      const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
      const probe = document.createElement("i"); probe.style.color = "var(--accent)"; document.body.append(probe);
      const accH = hueOf(parse(getComputedStyle(probe).color)); probe.remove();
      const off = (v) => Math.max(v.r, v.g, v.b) - Math.min(v.r, v.g, v.b) > 3 && !(accH !== null && Math.min(Math.abs(hueOf(v) - accH), 360 - Math.abs(hueOf(v) - accH)) < 14);
      const bad = new Set();
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        for (const prop of ["color", "backgroundColor", "borderTopColor", "borderBottomColor", "outlineColor", "fill", "stroke"]) {
          const v = parse(cs[prop] || "");
          if (v && v.a > 0 && off(v)) bad.add(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(" ")[0]} ${prop}=${cs[prop]}`);
        }
      }
      return [...bad];
    });
    check(`only the accent hue is on the page — ${theme}`, hued.length === 0, hued.slice(0, 6).join("; "));
    const links = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")));
    const badAnchors = await page.evaluate((ls) => ls.filter((h) => h.startsWith("#") && h.length > 1 && !document.getElementById(h.slice(1))), links);
    const internal = [...new Set(links.filter((h) => h.startsWith("/") && !h.startsWith("//")))];
    const broken = [];
    for (const h of internal) { const r = await page.request.get(BASE + h); if (r.status() >= 400) broken.push(`${h} ${r.status()}`); }
    check(`internal links + anchors — ${theme}`, !badAnchors.length && !broken.length, [...badAnchors, ...broken].join(", ") || `${internal.length} paths ok`);
    await page.screenshot({ path: `${OUT}/desktop-${theme}-hero.png` });
    check(`no console errors — ${theme}`, errors.length === 0, errors.slice(0, 3).join(" | "));
    await ctx.close();
  }
});

await group("overflow", async () => {
  const widths = [320, 360, 375, 390, 414, 600, 768, 900, 1024, 1280, 1440];
  for (const theme of ["light", "dark"]) {
    const over = [];
    for (const w of widths) {
      const { ctx, page } = await open(w, theme);
      await settle(page);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (sw > 0) over.push(`${w}px:+${sw}`);
      if (w === 390) await page.screenshot({ path: `${OUT}/mobile-${theme}-hero.png` });
      await ctx.close();
    }
    check(`no horizontal overflow at ${widths.length} widths — ${theme}`, over.length === 0, over.join(", "));
  }
});

await group("contact", async () => {
  const { ctx, page } = await open(1280, "light");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.locator('#contact button[type="submit"]').click();
  await page.waitForTimeout(300);
  const st = await page.evaluate(() => {
    const f = document.getElementById("kn-f-email");
    const msg = document.getElementById(f.getAttribute("aria-describedby"));
    return { invalid: f.getAttribute("aria-invalid"), text: msg?.textContent?.trim(), icon: !!msg?.querySelector("svg"), rule: getComputedStyle(f).borderBottomStyle };
  });
  check("contact error: aria-invalid + icon + text + dashed rule", st.invalid === "true" && !!st.text && st.icon && st.rule === "dashed", JSON.stringify(st));
  await ctx.close();
});

await group("ask", async () => {
  const { ctx, page } = await open(1280, "dark");
  await page.locator(".kn-ask").first().click();
  const input = page.getByPlaceholder(/Ask about the work/).first();
  await input.waitFor({ timeout: 5000 });
  await input.fill("What is his experience with Kafka?");
  await input.press("Enter");
  let answered = false;
  for (let i = 0; i < 40 && !answered; i++) { await page.waitForTimeout(500); answered = await page.evaluate(() => [...document.querySelectorAll("[role=dialog]")].some((d) => d.textContent.length > 250 && d.textContent.includes("What is his experience with Kafka?"))); }
  check("Ask: question answered in the panel", answered);
  await ctx.close();
});

await group("covers", async () => {
  const { ctx, page } = await open(1440, "light");
  const pats = await page.evaluate(() => [...document.querySelectorAll(".kn-gcard .kn-cover")].map((c) => c.dataset.pat));
  const repeats = pats.filter((p, i) => i && p === pats[i - 1]).length;
  check("gallery covers: no two neighbours share a texture", pats.length > 0 && repeats === 0, pats.join(","));
  const caps = await page.evaluate(() => [...document.querySelectorAll(".kn-cover-langs")].every((l) => l.querySelector(".kn-cover-cap")?.textContent === "Repo languages"));
  check("language bars are labelled as repo languages", caps);
  await ctx.close();
});

await group("motion", async () => {
  const { ctx, page, errors } = await open(1440, "light", { reduce: false });
  await page.waitForTimeout(3000);
  await settle(page);
  check("full-motion run: no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
});

await group("taps", async () => {
  const { ctx, page } = await open(390, "light");
  await settle(page);
  const small = await page.evaluate(() => [...document.querySelectorAll("main a, main button, footer a, footer button, header a, header button, nav a, nav button")]
    .filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && !el.closest("[aria-hidden=true]") && Math.min(r.width, r.height) < 44 && !(el.tagName === "A" && cs.display === "inline"); })
    .map((el) => `${el.className?.toString().split(" ")[0] || el.tagName} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`));
  check("tap targets ≥ 44px at 390px", small.length === 0, [...new Set(small)].slice(0, 10).join(", "));
  const metas = await page.evaluate(() => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.content));
  check("theme-color matches the light page", metas.length > 0 && metas.every((c) => c === "#f4f4f4"), metas.join(","));
  await ctx.close();
});

await group("palettes", async () => {
  for (const pal of ["mono", "oxblood", "plum", "ultraviolet", "redline", "parrot"]) for (const theme of ["light", "dark"]) {
    const { ctx, page } = await open(1280, theme, { path: `/?palette=${pal}` });
    await settle(page);
    await page.addScriptTag({ content: axeSrc });
    const got = await page.evaluate(() => document.documentElement.dataset.palette);
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "rule", values: ["color-contrast"] } })).violations.flatMap((x) => x.nodes.slice(0, 3).map((n) => n.target.join(" "))));
    check(`palette ${pal} / ${theme}: applied + contrast AA`, got === pal && v.length === 0, `${got}; ${v.join(" | ")}`);
    await ctx.close();
  }
  const { ctx, page } = await open(1280, "dark");
  const fill = await page.evaluate(() => { const b = document.querySelector(".kn-btn--accent"); const cs = getComputedStyle(b); return [cs.backgroundColor, cs.color]; });
  check("dark oxblood: filled buttons are deep maroon with white text", fill[0] === "rgb(176, 42, 66)" && fill[1] === "rgb(255, 255, 255)", fill.join(" / "));
  await ctx.close();
});

await group("field", async () => {
  const { ctx, page } = await open(1440, "dark", { reduce: false });
  const state = () => page.evaluate(() => ({ off: document.querySelector(".kn-bg").hasAttribute("data-off"), play: getComputedStyle(document.querySelector(".kn-sigfield-svg")).animationPlayState }));
  const top = await state();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2)); await page.waitForTimeout(600);
  const away = await state();
  check("hero field runs at the top, pauses off screen", !top.off && top.play === "running" && away.off && away.play === "paused", JSON.stringify({ top, away }));
  await ctx.close();
});

// ---- Round 1 regressions ----
await group("marquee", async () => {
  const { ctx, page } = await open(1440, "light", { reduce: true });
  await settle(page);
  const r = await page.evaluate(() => [...document.querySelectorAll(".kn-track")].map((t) => {
    const vis = [...t.querySelectorAll(":scope > div > *")].filter((el) => el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== "none");
    const texts = vis.map((el) => el.textContent.trim().slice(0, 40));
    return { shown: texts.length, unique: new Set(texts).size };
  }));
  check("reduced motion: marquees show each item once", r.length > 0 && r.every((x) => x.shown === x.unique), JSON.stringify(r));
  await ctx.close();
});

await group("dialogs", async () => {
  const { ctx, page } = await open(1440, "dark");
  // ⌘K from the nav pill
  const trigger = page.locator(".kn-island-ask");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await page.waitForSelector('[aria-label="Command palette"]');
  await page.waitForTimeout(200);
  const startFocus = await active(page);
  const inside = [];
  for (let i = 0; i < 14; i++) { await page.keyboard.press("Tab"); inside.push(await page.evaluate(() => !!document.activeElement?.closest('[aria-label="Command palette"]'))); }
  check("⌘K: input focused on open, Tab stays inside", /input/.test(startFocus) && inside.every(Boolean), `${startFocus}; ${inside.filter((x) => !x).length} escapes`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  const closed = (await page.locator('[aria-label="Command palette"]').count()) === 0;
  check("⌘K: Escape closes and focus returns to the opener", closed && /kn-island-ask/.test(await active(page)), await active(page));

  // search the stack
  await page.keyboard.press("Meta+k");
  await page.waitForSelector('[aria-label="Command palette"]');
  const input = page.getByPlaceholder(/Jump to a section/);
  const counts = {};
  for (const q of ["kafka", "langgraph", "whisper", "fastapi"]) {
    await input.fill(q); await page.waitForTimeout(80);
    counts[q] = await page.locator(".kn-pal-row:not(.kn-pal-row--ask)").count();
  }
  check("⌘K finds projects by stack term", Object.values(counts).every((n) => n > 0), JSON.stringify(counts));
  await input.fill("quantum annealing");
  await page.waitForTimeout(80);
  const askRow = await page.locator(".kn-pal-row--ask").textContent();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  const inAsk = await page.evaluate(() => document.querySelector('[aria-label="Command palette"]')?.textContent.includes("quantum annealing"));
  check("⌘K: no match offers Ask AI, Enter hands the query over", /Ask AI/.test(askRow) && inAsk, askRow);
  // Escape from the Ask tab after tabbing around
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);
  check("⌘K Ask tab: Escape still closes after tabbing", (await page.locator('[aria-label="Command palette"]').count()) === 0);
  await ctx.close();

  // project modal from the archive
  const m = await open(1280, "light");
  const row = m.page.locator("#archive .kn-row-btn").first();
  await row.scrollIntoViewIfNeeded();
  await row.focus();
  await m.page.keyboard.press("Enter");
  await m.page.waitForSelector('[aria-labelledby="kn-modal-title"]');
  await m.page.waitForTimeout(200);
  const ins = [];
  for (let i = 0; i < 8; i++) { await m.page.keyboard.press("Tab"); ins.push(await m.page.evaluate(() => !!document.activeElement?.closest('[aria-labelledby="kn-modal-title"]'))); }
  await m.page.keyboard.press("Escape");
  await m.page.waitForTimeout(250);
  const back = await active(m.page);
  check("project modal: Tab trapped, Escape closes, focus back on the row", ins.every(Boolean) && /kn-row-btn/.test(back), `${ins.filter((x) => !x).length} escapes; ${back}`);
  await m.ctx.close();
});

await group("gallery", async () => {
  const { ctx, page } = await open(1440, "light", { reduce: false });
  await page.waitForTimeout(800);
  const first = page.locator(".kn-gallery-track .kn-gcard").first();
  await page.evaluate(() => document.querySelector("#work")?.scrollIntoView());
  await page.waitForTimeout(800);
  await first.focus();
  await page.keyboard.press("Tab"); // ensure :focus-visible
  await page.keyboard.press("Shift+Tab");
  const seen = [];
  const n = await page.locator(".kn-gallery-track .kn-gcard").count();
  for (let i = 0; i < n; i++) {
    await page.waitForTimeout(900);
    seen.push(await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); const s = document.querySelector(".kn-gallery-sticky"); return { l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth, sl: s.scrollLeft }; }));
    if (i < n - 1) await page.keyboard.press("Tab");
  }
  const visible = seen.every((s) => s.l >= -2 && s.r <= s.vw + 2 && s.sl === 0);
  check("gallery: every focused card is on screen, sticky never scrolls sideways", visible, JSON.stringify(seen.map((s) => `${s.l}..${s.r}/sl${s.sl}`)));
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(900);
  const after = await page.evaluate(() => { const c = document.querySelector(".kn-gallery-track .kn-gcard").getBoundingClientRect(); return { left: Math.round(c.left), sl: document.querySelector(".kn-gallery-sticky").scrollLeft }; });
  check("gallery: wheel after keyboard keeps the track in sync", after.sl === 0 && after.left > -3000, JSON.stringify(after));
  await page.screenshot({ path: `${OUT}/gallery-after-keys.png` });
  await ctx.close();
});

await group("navband", async () => {
  for (const theme of ["light", "dark"]) {
    const { ctx, page } = await open(1440, theme);
    const y = await page.evaluate(() => { const b = document.querySelector(".kn-band"); return b.getBoundingClientRect().top + scrollY + 200; });
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => { const n = document.querySelector(".kn-island"); return { on: n.hasAttribute("data-over-band"), bg: getComputedStyle(n).backgroundColor }; });
    const box = await page.locator(".kn-island").boundingBox();
    await page.screenshot({ path: `${OUT}/nav-over-band-${theme}.png`, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
    const alpha = Number((st.bg.match(/[\d.]+(?=\)$)/) ?? ["1"])[0]);
    check(`nav over the band goes opaque — ${theme}`, st.on && (st.bg.startsWith("rgb(") || alpha >= 0.9), JSON.stringify(st));
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
    check(`nav back to glass at the top — ${theme}`, !(await page.evaluate(() => document.querySelector(".kn-island").hasAttribute("data-over-band"))));
    await ctx.close();
  }
});

await group("idle", async () => {
  const { ctx, page } = await open(1440, "dark", { reduce: false });
  await page.waitForTimeout(9000); // past the bounded image-well shimmer (5 × 1.6s)
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  const get = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const sample = async () => { const a = await get(); await page.waitForTimeout(2000); const b = await get(); return { recalcs: b.RecalcStyleCount - a.RecalcStyleCount, layouts: b.LayoutCount - a.LayoutCount, scriptMs: Math.round((b.ScriptDuration - a.ScriptDuration) * 1000), taskMs: Math.round((b.TaskDuration - a.TaskDuration) * 1000) }; };
  const hero = await sample();
  await page.evaluate(() => window.scrollTo(0, document.querySelector("#experience")?.offsetTop ?? 4000));
  await page.waitForTimeout(1500);
  const mid = await sample();
  // Per-frame work would be ~120 layouts in this 2 s window. The Ask bar's typed example lays out
  // once per character (~26/s while typing, 0 while it holds), so the bar is "under one per two frames".
  check("idle at the hero: no layout per frame", hero.layouts < 60, JSON.stringify(hero));
  check("idle mid-page: no style or layout work", mid.recalcs < 10 && mid.layouts < 5, JSON.stringify(mid));
  await ctx.close();
});

await group("drawers", async () => {
  const FEATURED = ["Nexus Swarm", "VoxAgent Neural", "LiveNexus AI", "ChronicleLedger", "VelocityEdge", "DataQuarantine"];
  for (const [w, theme] of [[1440, "dark"], [390, "light"]]) {
    const { ctx, page, errors } = await open(w, theme);
    const bad = [];
    // The archive's first rows skip the gallery six; they sit behind "Show all".
    await page.locator("#archive button", { hasText: /^Show all/ }).click();
    for (const t of FEATURED) {
      await page.locator(".kn-row-btn", { hasText: t }).first().click();
      await page.waitForTimeout(250);
      const d = await page.evaluate(() => {
        const m = document.querySelector(".kn-modal");
        return {
          drawer: !!m?.classList.contains("kn-modal--drawer"),
          secs: [...document.querySelectorAll(".kn-case-sec h4")].map((h) => h.textContent),
          flow: document.querySelectorAll(".kn-flow li").length,
          doc: document.querySelector(".kn-case-doc")?.getAttribute("href") ?? "",
          text: document.querySelector(".kn-case")?.textContent ?? "",
          fits: document.querySelector(".kn-modal-panel").getBoundingClientRect().right <= innerWidth + 1,
        };
      });
      // The READMEs' unbenchmarked headline claims; CPU thresholds like 80% are design values and stay.
      const leaks = d.text.match(/<\s?200\s?ms|\b1\s?ms\b|\b(70|99|100)\s?%|\b3x\b|zero data loss|sub-millisecond|no duplicates|banking-grade|production-grade/gi) ?? [];
      if (!d.drawer || d.secs.length < 5 || d.flow < 4 || !/\/blob\/main\/docs\/ARCHITECTURE\.md$/.test(d.doc) || leaks.length || !d.fits) bad.push(`${t}: ${JSON.stringify({ ...d, text: undefined, leaks })}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
    check(`case-study drawers: 6 featured, all sections, no unbenchmarked numbers — ${theme}`, bad.length === 0, bad.join(" | "));
    await page.locator(".kn-row-btn", { hasText: "RouteMaster" }).first().click();
    await page.waitForTimeout(250);
    const compact = await page.evaluate(() => ({ drawer: !!document.querySelector(".kn-modal--drawer"), card: !!document.querySelector(".kn-modal .kn-modal-panel") }));
    check(`non-featured repo opens the compact card — ${theme}`, compact.card && !compact.drawer, JSON.stringify(compact));
    await page.keyboard.press("Escape");
    check(`drawers: no console errors — ${theme}`, errors.length === 0, errors.slice(0, 2).join(" | "));
    await ctx.close();
  }
});

await group("bento", async () => {
  const { ctx, page } = await open(1440, "light");
  const t = await page.evaluate(() => { const a = document.querySelector(".kn-tile--eval a"); return a ? { href: a.getAttribute("href"), text: a.textContent } : null; });
  check("eval tile links to /evals with a pass rate and run date", !!t && t.href === "/evals" && /\d+%/.test(t.text) && /\d+\/\d+ · weekly run, \d{1,2} \w{3}/.test(t.text), JSON.stringify(t));
  await ctx.close();
  const m = await open(390, "light");
  // The bento holds only what nothing else on the page says: statement, now, the eval strip (full width).
  const tiles = await m.page.evaluate(() => { const g = document.querySelector(".kn-bento"); return { n: g.children.length, eval: Math.round(g.querySelector(".kn-tile--eval").getBoundingClientRect().width), grid: Math.round(g.getBoundingClientRect().width) }; });
  check("phone: bento is statement, now and a full-width eval strip", tiles.n === 3 && tiles.eval === tiles.grid, JSON.stringify(tiles));
  await m.page.locator(".kn-island-ask").click();
  await m.page.waitForTimeout(400);
  const inp = await m.page.evaluate(() => { const i = document.querySelector("[role=dialog] input, [role=dialog] textarea"); return i ? Math.round(i.getBoundingClientRect().bottom) : null; });
  check("phone: Ask input sits above where the keyboard starts (< 460px)", inp !== null && inp < 460, String(inp));
  await m.ctx.close();
});

// ---- Pen-drawn signature (footer) and monogram (nav) ----
await group("pen", async () => {
  const html = await (await fetch(BASE + "/")).text();
  const tag = html.match(/<svg[^>]*class="kn-pen kn-sig"[^>]*>/)?.[0] ?? "";
  const paths = (html.split('class="kn-pen kn-sig"')[1] ?? "").split("</svg>")[0].match(/<path /g)?.length ?? 0;
  check("signature: server HTML is fully drawn (no state, all strokes)", !!tag && !tag.includes("data-state") && paths >= 8, `${paths} paths; ${tag.slice(0, 80)}`);

  const strokes = (page, sel = ".kn-sig") => page.evaluate((sel) => {
    const svg = document.querySelector(sel);
    const ps = [...svg.querySelectorAll("path")].map((p) => getComputedStyle(p));
    return { state: svg.dataset.state ?? null, shown: ps.filter((c) => c.visibility === "visible").length, dashed: ps.filter((c) => c.strokeDasharray !== "none").length, n: ps.length };
  }, sel);
  const toFooter = (page) => page.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; window.scrollTo(0, document.body.scrollHeight); });

  const r = await open(1440, "light", { reduce: true });
  await toFooter(r.page); await r.page.waitForTimeout(500);
  const still = await strokes(r.page);
  check("signature: reduced motion shows it drawn, nothing animates", still.state === null && still.shown === still.n && still.dashed === 0, JSON.stringify(still));
  const mono = await strokes(r.page, ".kn-monogram");
  check("monogram: reduced motion shows HA drawn", mono.state === null && mono.shown === 4 && mono.dashed === 0, JSON.stringify(mono));
  await r.ctx.close();

  const { ctx, page, errors } = await open(1440, "dark", { reduce: false }); // no settle(): it would scroll past the footer
  await page.waitForTimeout(1400);
  const mark = await strokes(page, ".kn-monogram");
  const box = await page.evaluate(() => { const r = document.querySelector(".kn-island-mark").getBoundingClientRect(); const b = document.querySelector(".kn-monogram path").ownerSVGElement.querySelector("g").getBBox(); return { cx: r.x + r.width / 2, cy: r.y + r.height / 2, mx: r.x + b.x + b.width / 2, my: r.y + b.y + b.height / 2 }; });
  check("monogram: HA writes itself after the intro and sits centred in the ring",
    mark.state === "signed" && mark.shown === 4 && Math.abs(box.cx - box.mx) < 0.75 && Math.abs(box.cy - box.my) < 0.75, JSON.stringify({ mark, box }));
  const armed = await strokes(page);
  await toFooter(page); await page.waitForTimeout(1000);
  const mid = await strokes(page);
  await page.waitForTimeout(3200);
  const end = await strokes(page);
  check("signature: arms off screen, writes in order on scroll, ends as plain paths",
    armed.state === "armed" && armed.shown === 0 && mid.state === "signing" && mid.shown > 0 && mid.shown < mid.n && end.state === "signed" && end.shown === end.n && end.dashed === 0,
    JSON.stringify({ armed, mid, end }));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
  const away = await strokes(page);
  await toFooter(page); await page.waitForTimeout(700);
  const back = await strokes(page);
  check("signature: re-arms off screen and writes itself again on the next visit", away.state === "armed" && back.state === "signing", JSON.stringify({ away, back }));
  await page.waitForTimeout(3200);
  await page.locator(".kn-sig").click({ position: { x: 340, y: 160 } }); await page.waitForTimeout(300);
  const replay = await strokes(page);
  check("signature: a click replays it", replay.state === "signing" && replay.shown < replay.n, JSON.stringify(replay));
  check("pen: no console errors with full motion", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
});

// Persona review 3 (2026-12-07): the proof pages are reachable from the first screen, ⌘K and the
// footer; the hero stays one viewport at 1440; the signal thread never crosses text.
await group("proof", async () => {
  const { ctx, page } = await open(1440, "light", { reduce: false });
  const hero = await page.evaluate(() => ({
    links: [...document.querySelectorAll(".kn-hero-proof a")].map((a) => a.getAttribute("href")),
    cta: [...document.querySelectorAll(".kn-hero-ctas button")].some((b) => /Start a project/.test(b.textContent)),
    footer: [...document.querySelectorAll("footer nav a")].map((a) => a.getAttribute("href")),
    h: Math.round(document.querySelector("#hero").getBoundingClientRect().height),
  }));
  check("hero: Start a project + JD Match/evals links; footer links both; hero is one viewport at 1440", hero.cta && hero.links.join() === "/match,/evals" && hero.footer.join() === "/match,/evals" && hero.h <= 900, JSON.stringify(hero));
  await page.keyboard.press("Meta+k"); await page.waitForTimeout(400);
  await page.keyboard.type("evals"); await page.waitForTimeout(200);
  await page.keyboard.press("Enter");
  await page.waitForURL("**/evals", { timeout: 8000 }).catch(() => {});
  check("⌘K: \"evals\" + Enter opens /evals", page.url().endsWith("/evals"), page.url());
  await ctx.close();
  for (const w of [1440, 1024, 900]) {
    const { ctx: c, page: pg } = await open(w, "light", { reduce: false });
    await settle(pg);
    await pg.waitForTimeout(1200); // the thread rebuilds 150ms after layout settles
    const r = await pg.evaluate(() => {
      const line = document.querySelector(".kn-signal-line");
      if (!line) return { err: "no thread" };
      const box = line.ownerSVGElement.getBoundingClientRect();
      const ox = box.left + scrollX, oy = box.top + scrollY;
      const masked = [...document.querySelectorAll("main .kn-marquee-host")].map((e) => { const b = e.getBoundingClientRect(); return [b.top + scrollY - 6, b.bottom + scrollY + 6]; });
      const pts = [];
      const total = line.getTotalLength();
      for (let l = 0; l < total; l += 3) { const q = line.getPointAtLength(l); const y = q.y + oy; if (!masked.some(([a, b]) => y >= a && y <= b)) pts.push([q.x + ox, y]); }
      const rects = [];
      const tw = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (!n.textContent.trim() || n.parentElement.closest(".kn-gallery-pin")) continue; // pinned cards are opaque and move
        const cs = getComputedStyle(n.parentElement);
        if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) if (q.width && q.height) rects.push([q.left + scrollX - 3, q.top + scrollY - 3, q.right + scrollX + 3, q.bottom + scrollY + 3, n.textContent.trim().slice(0, 24)]);
      }
      const hits = new Set();
      for (const [x, y] of pts) for (const [l, t, rr, b, txt] of rects) if (x >= l && x <= rr && y >= t && y <= b) hits.add(txt);
      return { hits: [...hits].slice(0, 5), samples: pts.length };
    });
    check(`signal thread crosses no text at ${w}px`, !r.err && r.hits.length === 0 && r.samples > 500, JSON.stringify(r));
    await c.close();
  }
});

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
