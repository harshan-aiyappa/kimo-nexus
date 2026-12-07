# Kimo Nexus — 2027 Revamp ("Mono")

> Supersedes the Drake-template layout in `docs/archive/design/UX_REVAMP.md` (kept for history). Tokens and motion
> rules here override `docs/archive/design/DESIGN_SYSTEM.md` where they disagree. Copy still comes only from
> `src/lib/content.ts` / `src/lib/work.ts`. No new claims were added for the redesign.

## Why revamp

The 2025 build is clean but reads as a template: sticky profile card on the left, icon rail on the
right, hero, then the same card grid section after section. Once a reviewer has seen two Awwwards
"developer portfolio" templates, they have seen this one. What it lacks:

- **No hierarchy between sections.** Services, Skills, Work and Testimonials all use the same
  bordered card, so nothing feels more important than anything else.
- **The best feature is hidden.** A grounded AI assistant that can drive the page sits behind
  a ⌘K search icon. For a *Full-Stack AI Engineer* that should be the first thing a visitor
  touches.
- **The sidebar takes 334px of width** on every scroll position, which squeezes the work, the
  part that matters most.
- **The loader delays LCP by about 1.5s** on first visit, for a monogram, and replays it on every session.

## Persona panel

The work was split across two groups of personas: the people who **build** the page and the
people who **use** it. Each one has a brief and a veto.

### Build-side personas (reference board in brackets)

| Persona | Owns | Calls made |
|---|---|---|
| **Art director** (Awwwards, Godly, CSS Design Awards) | Identity, type, colour | Grotesk + italic serif pairing (Schibsted Grotesk / Instrument Serif / Geist Mono; Geist sans replaced 2026-12-07). Palette "Mono": black, grey and white only (see Tokens; replaced "Parrot" green on 2026-12-02, [ADR 0001](../decisions/0001-monochrome-palette.md)). "Harshan" written in one pen line closes the page, and the nav's HA monogram is drawn in the same pen. |
| **Motion designer** (Codrops, Awwwards SOTD) | Signature motion, rhythm | Five signatures only: line-mask headline reveal, scroll-pinned horizontal gallery, cursor-following preview on the archive list, scroll-linked timeline fill, magnetic CTAs. Everything else is a 0.7s fade-up. A custom cursor on fine pointers only. |
| **UX / IA strategist** (Mobbin, One Page Love) | Flow, scan path, nav | Drop the sidebar. One floating "island" nav carries the monogram + scroll-progress ring, section links, Ask and the theme switch. Featured work moves up to straight after About. The 10-second scan has to answer: who, what, proof, how to contact. |
| **Layout / product designer** (BentoGrids, Land-book, Dribbble, Behance) | Section composition | About becomes a bento (statement, portrait, stats, "now", local time, résumé, education). Services become an editorial numbered index. Work splits into a featured *gallery* plus a dense *archive* table. Each section gets a distinct shape. |
| **Content strategist** | Copy, proof | No new claims. Every number and role comes from `content.ts`. Italic serif marks the one word per headline that carries meaning. |
| **Accessibility specialist** | WCAG 2.2 AA | Body contrast ≥ 4.5:1 in both themes. Every motion gated by `prefers-reduced-motion`, with marquee, pin, cursor and magnetic all off. The custom cursor never hides the system cursor for keyboard or touch users. Marquee duplicates are `aria-hidden`. Focus rings stay visible. Skip link kept. |
| **Performance engineer** | Core Web Vitals | Loader rebuilt as a short first-visit intro: about 1.6s, once per session, skippable, and it never paints on repeat visits, under reduced motion or with JS off. The page renders underneath it. Dot-grid canvas removed (main-thread rAF on every scroll) in favour of CSS gradients + grain. Animate transform/opacity/clip-path only. No WebGL, no new runtime deps. |

### User-side personas (who the page must convince)

| Persona | Arrives from | Needs in < 30s | Where the page answers it |
|---|---|---|---|
| **Hiring manager, AI/platform team** | LinkedIn / referral, desktop | Seniority, AI-in-production proof, current role | Hero line + stats, Ask bar ("Is he a fit for a senior AI role?"), featured gallery |
| **Staff engineer / interviewer** | Résumé link | Depth: repos, architecture, real stacks | Archive table (stack per row, GitHub link), project modal |
| **Recruiter** | Search / ATS | Title, location, availability, résumé | Hero meta row (role · location · live local time · availability), résumé in nav + bento |
| **Founder / client** | Referral, mobile | Can he ship end to end? How to reach him | Services index, peers marquee, contact close |
| **Peer engineer on mobile** | X / GitHub profile | Fast load, readable, no jank | No loader, no pinning on touch, single column, 44px targets |

## Information architecture

```
Island nav (fixed, centred): [HA ◔progress] Work · About · Experience · Contact   [✦ Ask ⌘K] [◐]
  01 Hero        — meta row · headline · lead · Ask bar · CTAs (work · start a project · résumé · "Hiring?" JD Match/evals) · portrait card · stats
     Marquee     — stack ticker (full-bleed)
  02 About       — statement (two columns on wide screens) · Ask AI eval strip
  03 Work        — featured gallery (pinned horizontal on desktop) + filterable archive table ("All" leads with the projects the gallery doesn't show)
  04 Services    — numbered editorial index
  05 Stack       — grouped skills
  06 Experience  — sticky title + scroll-filled timeline
  07 Peers       — two-row testimonial marquee
  08 Contact     — giant CTA + form
     Footer      — local time, back to top, signature (written on scroll)
```

Work moves ahead of Services because the user personas came for proof, not a service menu.

**Project detail (2026-12-07).** The six featured repos open a right-hand case-study drawer (a
full-screen sheet on phones): problem, data flow, three decisions with the alternative each beat,
what happens when it breaks, design parameters, stack, GitHub and the architecture doc. Content is
condensed from each repo's README, `docs/ARCHITECTURE.md` and `docs/FAILURE_SCENARIOS.md`
(`src/lib/caseStudies.ts`). The READMEs' headline numbers ("<200 ms", "1 ms", "99%", "zero data
loss") were never benchmarked, so they stay out; config values that are facts of the design (a TTL,
a beam size, a CPU threshold) stay in, and the drawer says these are design notes, not production
measurements. Every other project keeps the compact card.

**About bento (2026-12-07, round 3).** Statement, Now, and the Ask AI eval result as a full-width
strip (pass rate, what it measures, n/N and run date; links to `/evals`). The two counts, local time,
education and résumé tiles went: each repeated the hero, the archive, the timeline or the nav.
Round 4 dropped Now too: it printed Experience row 1's remit word for word, and the hero's NOW
card says the same. The statement sets its big line beside the paragraphs from 1100px.

**Length (round 3).** The persona review measured 16.5 viewports at 1440. Cut without dropping
content: the pinned gallery's track moves 1/0.6 px per px of scroll (987px less pin) and its cards
sit centred; the archive previews 8 rows and starts with non-gallery projects; the bento lost four
tiles; the freelance panel lost an offers grid that repeated the service rows (the data stays for
Ask). 14,850 → 12,985px on desktop, 13,761 → 12,316px on phones.

**Proof pages.** `/match` and `/evals` are linked from the hero ("Hiring?"), ⌘K (as Page rows with a
one-line description) and the footer. The local Ask fallback says plainly that no production
metrics are published when asked for them. Its intent words match whole words only (round 4:
"roi" had fired inside "android", "call" inside "specifically"), and the phone menu lists both pages.

**Peers (round 4).** Quotes carry how the person worked with him, as their LinkedIn
recommendation states it, and the section links to those recommendations. Three engineer and
intern recommendations replaced SEO, market-research and HR quotes. Quotes are whole sentences,
word for word; a card without a recorded relationship shows none rather than a guess.

**Hero entrance (round 4).** The hero's fade-ups and the headline's line mask are CSS animations
(`.kn-rise`, `.kn-min--css`), not framer Reveals, so the hero is in the first paint rather than
after hydration. They are held while the intro covers the page: the head script sets
`data-intro="skip"` before first paint when there is no intro, and the intro sets `"done"` as it
lifts. The noscript block releases every reveal. Counters near the fold keep their value; screen
readers get the final number, never the moving digits.

## Tokens

### Colour: "Mono"

Black, grey and white only, chosen by Harshan on 2026-12-02 to replace the single-hue "Parrot"
green system ([ADR 0001](../decisions/0001-monochrome-palette.md)). Every grey is pure
(R = G = B), and `npm run check:palette` fails the build if a colour with hue appears in `src/`.

Without hue, each job colour used to do moves to something else:

| Job | Was (Parrot) | Now (Mono) |
|---|---|---|
| Emphasis | green gradient word | ink serif italic + an underline that draws on scroll |
| "You can act on this" | green fills | ink fills (inverted pills); ghost buttons get a grey outline |
| Focus | green ring | 2px ink outline, 3px offset over canvas (reads as a double ring) |
| Errors | red | icon + message + a 2px ink rule under the field (WCAG 1.4.1) |
| Atmosphere | forest-green glow | soft grey light, hairline grid, grain |
| Cover identity | green language bars | ink ramp (100/62/38/20%) + one of five textures per project |
| Rhythm | — | the Services band inverts to the opposite theme: the page's one big contrast moment |

Dark mode stops at `#0a0a0a` / `#ededed`, not pure black and white, to avoid halation on OLED
phones.

### Accent: one hue on top of Mono (2026-12-03, [ADR 0003](../decisions/0003-accent-palettes.md))

Surfaces, text and lines stay grey. The accent role (filled pills, indices, the drawn
underline, live dots, the signal field) takes one hue, picked by `<html data-palette>`:

| Palette | Light (`--hue-l`) | Dark (`--hue-d`) | Worst contrast, light / dark |
|---|---|---|---|
| mono | `#0a0a0a` | `#ededed` | 16.6 / 14.6 |
| **oxblood** (default) | `#8c1d2f` | `#e8647c` | 7.6 / 5.3 |
| plum | `#73296f` | `#df93d8` | 7.7 / 7.6 |
| ultraviolet | `#5a3fd4` | `#a99bff` | 5.7 / 7.2 |
| redline | `#c41230` | `#ff6b6b` | 5.1 / 6.1 |
| parrot | `#137035` | `#4fd67a` | 5.2 / 9.1 |

"Worst" is against surface-2, the darkest light surface and lightest dark one. Text on a filled
accent is white in light mode and `#0a0a0a` in dark. The inverted band uses the opposite
theme's value. `PALETTE` in `src/app/layout.tsx` sets the default; `?palette=<name>` previews
another for the tab's session. `check:palette` allows hue only between the `palette:start` and
`palette:end` markers in `globals.css`.

| Token | Light | Dark | Contrast vs canvas (light / dark) |
|---|---|---|---|
| canvas | `#f4f4f4` | `#0a0a0a` | — |
| surface / surface-2 | `#ffffff` / `#ebebeb` | `#141414` / `#1c1c1c` | — |
| ink | `#0a0a0a` | `#ededed` | 18.0 / 16.9 |
| ink-2 | `#2e2e2e` | `#c4c4c4` | 12.3 / 11.4 |
| muted (also field and ghost-button borders) | `#666666` | `#8c8c8c` | 5.2 / 5.9 |
| hairline (decorative only) | `#dcdcdc` | `#262626` | 1.25 / 1.31 |
| accent-ink on accent | `#ffffff` | `#0a0a0a` | see Accent table |

### Type, shape, glass

- **Type:** Schibsted Grotesk (display + body; its serifed capital I keeps "AI" from reading as "Al"), Instrument Serif italic (one accent word per headline),
  Geist Mono (labels). Hero `clamp(3rem, min(7.4vw, 13vh), 8.2rem)`, section `clamp(2.2rem, 5.2vw, 4.6rem)`.
- **Shape:** 28px panel radius and 999px pills. Surfaces use a 1px hairline plus an inner
  highlight in place of a drop shadow.
- **Glass:** only the island nav, the Ask bar and the hero chip use `backdrop-filter`.
- **Portrait:** black-and-white (it stays greyscale on hover; hover adds contrast), a 1px
  ink-to-grey frame on the hero card, a face-centred crop. One face per screen size
  (persona panel 2026-12-07, 57/70 vs 32 for the old two-photo layout): the hero card from 720px,
  the 44px ring avatar beside the name on phones (the card is hidden there, so phones fetch
  ~6 KB of portrait instead of ~99 KB). About has no photo tile.
- **Project covers:** built from real data: category, the repo's GitHub language breakdown
  (`scripts/sync-repo-languages.mjs`) and a small line drawing of the domain (`CoverGlyph.tsx`:
  VAD-gated waveform or scope trace for voice, agent graph or model router for AI, event log or
  node ring for distributed, record lanes with a quarantined record or drifted distribution for
  data, layered gate or rate-limit grid for infra). Two drawings per domain alternate in archive
  order, details seeded from the project id. No title on the cover: the card, row and drawer
  already print it. The repos' own images are AI-generated illustrations, so they are not shown
  as proof of work.
- **Mobile-first:** base styles are single-column phone layouts, and `min-width` breakpoints
  add tablet (720/900) and desktop (1024/1100). Pinning, the cursor and hover previews switch
  on only for `(min-width:1024px) and (hover:hover) and (pointer:fine)`.

### States
- **Intro, "Tuning in":** an ink oscilloscope trace settles from noise into a clean sine
  while a 000→100 counter runs and the name rises. Then the panel lifts and the hero headline reveals.
- **Skeletons:** image wells shimmer until the image paints (with a bounded iteration count),
  and the Ask answer shows skeleton lines until the first token.

## Motion system

| Signature | Where | Reduced-motion fallback |
|---|---|---|
| Line-mask reveal | Hero + section headings | Text shown at rest |
| Pinned horizontal gallery | Featured work, ≥ 1024px + fine pointer | Native horizontal snap strip |
| Cursor-follow preview | Archive rows, fine pointer | None (rows are self-sufficient) |
| Scroll-filled timeline | Experience | Line drawn fully |
| Magnetic CTAs + custom cursor | Buttons, cards | Off |
| Marquees | Stack ticker, peers | Static wrap / grid |
| Signal thread | One line from under the ticker to Contact, drawn by scroll. It runs down the left gutter through each section and sweeps across the page only in the empty band before the next index (≥ 90px); full-bleed marquee rows mask it out. Positions come from layout offsets, so an unplayed Reveal's translate can't shift a node off its label. The inverted band's panel: the line enters and leaves through its straight top and bottom edges (a short sweep where the gap is under 90px), waves start clear of its corner, and the swing stays inside it. `verify:ui` checks it overlaps no text at 1440/1024/900 | Off (≥ 900px only) |
| Signal field | Hero background: five accent sine lines drift sideways and breathe; they swell and quicken while Ask AI streams an answer (`html[data-ask-busy]`) | Still lines |
| Lit grid | Hero grid picks up the accent in a 220px circle under a fine pointer (CSS variables written once per pointer move, no running loop) | Off |
| Footer signature | "Harshan" writes itself in one pen line when the footer scrolls in (about 3.2 s): the H's two downstrokes, connected script, an arc that hooks back, an accent tick, then a long line that is the H's crossbar and trails off. Gestures from how Harshan signs; geometry generated by `scripts/build-signature.mjs` (letterforms from EMS Allure, OFL), nothing traced. Click replays | Fully drawn, static |
| Nav monogram | The HA in the progress ring writes itself once the intro has gone: H downstrokes, the A in one up-and-down, one swipe through both as their crossbar. Hover replays | Fully drawn, static |

The hero background pauses (`animation-play-state`) once it leaves the viewport. So do the
marquees, waveform, caret and scroll cue (`useOffscreen` sets `data-offscreen`), and the Lenis
loop sleeps after 20 idle frames: mid-page idle does no style or layout work.

Dialogs (⌘K palette, project card, case-study drawer) share `useDialog`: focus moves in on open,
Tab cycles inside, Escape closes from anywhere in the document, focus returns to the opener.
On phones the palette hugs the top edge, because the keyboard overlays the lower half (a bottom
sheet would put the input under it).

Easing `cubic-bezier(.22,1,.36,1)` for enter. Stagger 60–90ms. Only `transform`, `opacity` and
`clip-path` are animated.

## Acceptance checks

- `npm run lint` and `npm run build` pass.
- No horizontal overflow at 390px and 1440px, in either theme.
- No console errors. The Ask flow still works from the hero bar (it opens the palette in Ask
  mode with the question asked).
- Reduced-motion: no pinning, no marquee movement, no custom cursor, no intro.
- Content: every figure traces to `profile/resume.pdf`; every project card matches its repo's
  code (audit 2026-11-24). Years of experience are computed from 2021-02-01 at build time,
  floored to the half-year.
- Responsive sweep: 11 widths (320–1920) × 2 themes, no overflow, clipped text or small targets, and desktop hero stats above the fold.
- Gap verification (14 checks): no retracted claims, years consistent, résumé byte-identical, every Stack tool traced, all repo links public, metadata, no keys in bundles.
- E2E suite (43 checks: nav, palette, Ask, archive, gallery, modal, theme, form, mobile,
  reduced motion, axe WCAG 2.2 AA in both themes): all pass.
- `npm run verify:ui -- <baseUrl>` (`scripts/verify-ui.mjs`, 55 checks, all pass 2026-12-07): axe in both themes, accent-only hue scan,
  overflow at 11 widths, every palette × theme for contrast, dialogs (focus trap, Escape, focus
  return), ⌘K search by stack term, gallery keyboard focus, nav over the inverted band, idle
  work (no style/layout mid-page), case-study drawers (every section present, no unbenchmarked
  README numbers), eval tile, phone layout: all pass.
