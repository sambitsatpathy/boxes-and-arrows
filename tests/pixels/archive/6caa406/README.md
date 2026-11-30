# Archived legacy pixel baseline (6caa406 era)

This directory holds the 40 PNGs plus the flat `manifest.json` / `assertions.json`
used by the pixel gate from the refactor through Phase 3. `tests/PIXELS.md`
records the original capture from the clean `806caf9` worktree on `:8766`;
the ADR froze this baseline at `6caa406`.

It is archived, **not** the expected result for the built Next app in `out/`.
The Phase 4 baseline is `tests/pixels/manifest.json`, labelled `next-v1` v2,
captured from a fresh server serving `out/` under the same §4 protocol.
The harness rejects unversioned/legacy manifests in compare mode, so these
hashes cannot silently be used as expected for `out/`.
