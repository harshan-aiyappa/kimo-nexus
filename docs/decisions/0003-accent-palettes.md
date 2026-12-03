# ADR 0003: One accent hue on top of Mono

- **Status:** Accepted, 2026-12-03 (default palette: oxblood, open to change)
- **Amends:** [ADR 0001](0001-monochrome-palette.md). The surfaces stay grey; the accent role gets a hue again.

## Context

Mono shipped on 2026-12-02 (PR #8). A day later Harshan asked for new palette ideas, applied.
His favourite colours are black, parrot green, red, maroon and purples. He has rejected a
lime "Drake" look, Ember orange, and mixing several of his favourites at once.

## Decision

Keep Mono for every surface, text colour and line. Give the `--accent` role one hue, picked by
`<html data-palette>` from six options (mono, oxblood, plum, ultraviolet, redline, parrot).
Each palette is two values: `--hue-l` for light surfaces and `--hue-d` for dark ones. Each
value clears 4.5:1 against all three surfaces of its theme and against the text drawn on it.

- **Default:** oxblood (`#8c1d2f` / `#e8647c`). It's from his favourites (maroon), rare on
  engineering portfolios, and reads as editorial next to the Instrument Serif italic rather
  than as a SaaS button colour.
- **Preview:** `?palette=<name>` overrides the default for the tab's session, so any option
  can be judged on the real site (locally or on a Vercel preview) before changing `PALETTE`.
- **Guard:** `check:palette` allows hued literals only between the `palette:start` and
  `palette:end` markers in `globals.css`. Anything else with hue still fails.

## Consequences

- **Better:** "you can act on this" has a colour shortcut again, without bringing back a tinted
  page. The emphasis word keeps ink letters and gets an accent underline. Switching palette is
  a one-word change.
- **Worse:** six palettes is six things to keep accessible. The test suite runs axe colour
  contrast on all six, in both themes. In dark mode the deep hues have to lighten to pass on
  near-black, so dark oxblood reads rose rather than maroon. The OG image and icons are still
  monochrome; they match any palette but don't carry the accent.
- **Rejected:** tinting the neutrals toward the hue (Parrot did this; it reads as a theme, not
  a brand), two accents (too much, by his own call), and a runtime palette picker for visitors
  (a portfolio should have one identity).
