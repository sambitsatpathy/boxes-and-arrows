# Phase 4 — harness cutover and intentional re-baseline

Gate: **40/40 against the new `next-v1` v2 baseline with no `FLAKE`** (passed).

## What changed

- `tests/pixel-baseline.mjs` and `tests/smoke.mjs` now default to the built Next
  app in `out/`, served from a fresh threaded HTTP server at
  `http://127.0.0.1:8771/` (`APP_URL` still overrides). The retired legacy
  hosts `:8765`/`:8766` are no longer defaults.
- Both harnesses fail loudly on `requestfailed` (URL + `errorText`, font
  aborts exempt) and retry a navigation that lost a socket; the final error
  names every failed asset. The pixel probe page got the same retry/robustness
  treatment as the case pages, and now waits for course data before discovering
  lesson ids.
- Pixel manifest is versioned: `version: 2`, `label: "next-v1"`, `source`,
  `capturedAt`, `cases` (and the same version/label in `assertions.json`).
  `compare` rejects an unversioned or wrong-version manifest before capturing;
  `capture` requires `INTENTIONAL_REBASELINE=1`, so a legacy manifest cannot be
  used as expected for `out/` and a baseline cannot be overwritten by accident.
- The old flat 40-PNG baseline was `git mv`-ed to
  `tests/pixels/archive/6caa406/` with a README explaining that it describes
  the legacy host. Active `tests/pixels/` now holds only the new baseline.
- Full §4 protocol retained: 40 cases with explicit lesson + step indices,
  Google Fonts blocked, `prefers-reduced-motion: reduce`, seeded
  `Math.random`/`localStorage`, mascot/confetti hidden with `visibility:hidden`,
  focus blurred before capture, horizontal overflow asserted, PNG-dimension
  mismatches printed as `FLAKE` and counted as failures. DOM/data assertions
  are still checked alongside the hashes.

## Evidence (built from `ca3dd86`)

| Gate | Result |
|---|---|
| `npm run build` | static export generated, `out/index.html` present |
| `npm run typecheck` | clean |
| `npm test` | 13/13 pass |
| `npm run smoke` (default URL → `out/`) | 4/4 scenarios, no console errors |
| `INTENTIONAL_REBASELINE=1 node tests/pixel-baseline.mjs capture` | 40/40, one intentional re-baseline |
| `node tests/pixel-baseline.mjs compare` (run 1) | 40/40, no `FLAKE` |
| `node tests/pixel-baseline.mjs compare` (run 2) | 40/40, no `FLAKE` |
| Manifest integrity | 40 case hashes, 40 distinct; 40 assertion records |

`CLAUDE.md` was not touched; it remains gated on the on-device `Allow once`
consent for Phase 5.
