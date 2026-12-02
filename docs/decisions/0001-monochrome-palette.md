# ADR 0001: Black, grey and white replace Parrot green

- **Status:** Accepted, 2026-12-02
- **Supersedes:** the "Parrot" palette (live 2026-11-24, PR #2)

## Context

The 2027 revamp shipped with one hue, parrot green, chosen from Harshan's favourite colours.
Every interactive element, the emphasis word, the glow and the covers were green, and red
was used for form errors. Harshan then asked for the palette to come from black, grey and
white only.

## Decision

Use pure greys (R = G = B) in both themes. Keep the token names (`--accent` and others) so
components don't change, and resolve accent to ink. Move every job that hue did to type,
inversion, line weight, texture or motion (see `docs/design/REVAMP_2027.md` §Colour). Guard it
with `scripts/check-palette.mjs` (`npm run check:palette`).

## Consequences

- **Better:** the portrait and the work carry the page. Contrast is higher everywhere (ink is
  18:1 on canvas). Errors no longer rely on colour alone (WCAG 1.4.1). One rule is easy to
  defend and to check by machine.
- **Worse:** there's no colour shortcut for "clickable", so affordance relies on shape (pills,
  outlines, arrows) and on hover and focus states. Covers lose the colour that told them
  apart, so each gets a texture instead. Monochrome sites can read as cold; the serif italic,
  grain and the inverted band are there to keep warmth and rhythm.
- **Rejected alternatives:** keeping a sliver of parrot green for focus and the live dot
  (breaks "no hue"); keeping red for errors (breaks it too, and icon + text already carries
  the meaning); a full-colour portrait as the only hue (striking, but it's still hue).
