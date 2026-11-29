# Pixel baseline

`tests/pixel-baseline.mjs` implements the §4 visual non-regression gate from
`docs/a11y-visual-nonregression-spec.md`. It is separate from `tests/smoke.mjs`
(structural HTML fixtures) so the refactor worker's harness is untouched.

## Baseline provenance

- Captured from a detached worktree at **`806caf9`** (clean tree, before the refactor),
  served on `http://127.0.0.1:8766/`.
- Worktree path: `/Users/sambit/.hermes/profiles/coder/cache/scratch/ba-baseline`.
- 40 screenshots in `tests/pixels/`, `manifest.json` with SHA-256 hashes (exact
  match, threshold 0), and `assertions.json` with the DOM/data facts of each
  capture (lesson, step index, entity count, link count, entity types, quiz
  answered count, view, SVG presence). Compare checks both files.
- Every screenshot uses an **explicit lesson + step index**, never "first matching
  step": minimal scene `request-lifecycle#0`, simple diagram `#1`, breakpoint
  diagram `#8`, dense zone+crowd `napkin-math#3`, dense links `storage-engines#6`,
  ring `consistent-hashing#1`, ghost `vertical-horizontal#3`, panel-only
  `guarantees-tradeoffs#3`, quiz `request-lifecycle#9`.
- Chrome: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
  `deviceScaleFactor: 1`, `prefers-reduced-motion: reduce`, seeded `Math.random`,
  seeded `localStorage`, captured only after the splash is gone and fonts are ready.
- **External Google Fonts are deliberately blocked** in both capture and compare.
  With the real network, font subsets occasionally load in a different order and
  produce false pixel diffs (reproduced repeatedly). Both sides therefore render
  with the same system fallback faces. This still catches refactor-induced
  geometry, palette and layout changes, but will not catch a font-only regression;
  if that matters, cache the font files locally and re-baseline.
- `.mascot-dock` and `canvas.confetti` are hidden with `visibility:hidden` before
  each capture, per §4; horizontal overflow is asserted separately.

## Commands

```sh
# Re-capture from the clean worktree (only when intentionally moving the baseline)
APP_URL=http://127.0.0.1:8766/ node tests/pixel-baseline.mjs capture

# Verify the working tree against the baseline
APP_URL=http://127.0.0.1:8765/ node tests/pixel-baseline.mjs compare
```

Self-check on the clean worktree: capture 40/40, independent compare 40/40,
40 distinct hashes (including unanswered vs. correct vs. wrong quiz states).
