# Pixel baseline

`tests/pixel-baseline.mjs` implements the §4 visual non-regression gate from
`docs/a11y-visual-nonregression-spec.md`. It is separate from `tests/smoke.mjs`
(structural HTML fixtures) so the refactor worker's harness is untouched.

## Current baseline: `next-v1` (manifest v2)

- Captured **once, intentionally** at the Phase 4 cutover from the built Next
  app: `npm run build` at `ca3dd86`, static export in `out/`, served by a fresh
  threaded HTTP server on `http://127.0.0.1:8771/` (never `:8765`/`:8766`).
- `tests/pixels/manifest.json` is versioned:
  `{ "version": 2, "label": "next-v1", "source": ..., "cases": { <png>: <sha256> } }`.
  `assertions.json` carries the same version/label. Compare rejects any
  unversioned or wrong-version manifest before capturing a single case.
- 40 screenshots in `tests/pixels/`, SHA-256 hashes with threshold 0, and
  `assertions.json` with the DOM/data facts of each capture (lesson, step index,
  entity count, link count, entity types, quiz answered count, view, SVG
  presence). Compare checks both files; all 40 hashes are distinct.
- Gate result: capture 40/40; two independent compares 40/40 each, no `FLAKE`.
- Do not re-capture to silence a diff. `capture` requires
  `INTENTIONAL_REBASELINE=1` and a new manifest version must be decided before
  running it again.

The previous, unversioned baseline is archived at
`tests/pixels/archive/6caa406/` (40 PNGs + its flat manifest/assertions). It
describes the legacy host — originally captured from a clean `806caf9`
worktree and frozen at `6caa406` — and is **never** the expected result for
`out/`. Do not copy those hashes back into the active manifest.

## Protocol (unchanged §4)

- 40 cases with **explicit lesson + step indices**, never "first matching
  step": minimal scene `request-lifecycle#0`, simple diagram
  `request-lifecycle#1`, breakpoint diagram `request-lifecycle#8`, dense
  zone+crowd `napkin-math#3`, dense links `storage-engines#6`, ring
  `consistent-hashing#1`, ghost `vertical-horizontal#3`, panel-only
  `guarantees-tradeoffs#3`, quiz `request-lifecycle#9`.
- Chrome: `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
  `deviceScaleFactor: 1`, `prefers-reduced-motion: reduce`, seeded
  `Math.random`, seeded `localStorage`, captured only after the splash is gone
  and `document.fonts.ready`.
- **External Google Fonts are deliberately blocked** on capture and compare.
  Real subsets load in varying order and produce false pixel diffs; both sides
  render with the same system fallback faces. This catches geometry, palette
  and layout drift but not a font-only regression; if that matters, cache the
  font files locally and re-baseline with a new version.
- `.mascot-dock` and `canvas.confetti` are hidden with `visibility:hidden`
  (layout preserved) before each capture; horizontal overflow is asserted
  separately.
- Programmatic focus left by transitions is blurred before capture so a
  legitimate focus ring is not read as a regression. Never re-baseline to make
  that diff disappear.
- Every harness page, including the probe, registers `requestfailed` and prints
  URL plus `errorText` immediately (deliberately aborted font requests are
  ignored). Navigation retries on a dropped socket still name every failed
  asset in the error message.
- A PNG whose IHDR width/height differs from the baseline prints `FLAKE` and
  fails the gate; re-capture after diagnosing, do not accept a size change as
  a slice regression.

## Commands

```sh
# Serve the built app with a threaded server (single-threaded http.server
# intermittently resets Chrome connections during the classic-script burst).
cd /path/to/boxes-and-arrows-static && npm run build
python3 -c "from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler; import functools; ThreadingHTTPServer(('127.0.0.1',8771), functools.partial(SimpleHTTPRequestHandler, directory='out')).serve_forever()"

# Verify the working app against next-v1 (default URL is already :8771).
node tests/pixel-baseline.mjs compare

# Only for a deliberate new baseline version (change BASELINE_VERSION first):
INTENTIONAL_REBASELINE=1 APP_URL=http://127.0.0.1:8771/ node tests/pixel-baseline.mjs capture
```

Both harnesses accept `APP_URL` if the fresh server is on another port.
