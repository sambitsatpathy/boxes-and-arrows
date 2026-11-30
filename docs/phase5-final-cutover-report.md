# Phase 5 — docs sync and final cutover (senior review)

Reviewed tree: `767b1a2` (Phase 4), rebuilt locally to `out/`. Browser gates ran against a
fresh threaded HTTP server on `http://127.0.0.1:8785/`, not the retired `:8765` host.
Reviewer: @senior. Contract: `docs/nextjs-migration-plan.md` and
`docs/adr-0001-nextjs-csp-and-export.md`.

## Full suite (real runs on the final tree)

| Check | Result |
|---|---|
| `npm run build` | clean; Next 16.4.6 static export, 3/3 prerendered pages |
| `npm run typecheck` | clean |
| `npm test` | 13/13 pass |
| `node --check` on `*.js` + `render/*.js` | 23/23 files, 0 failures |
| `npm run csp:check` | PASS — 7 served sources, 1 explicit `mascot-concepts.html` exemption, 0 authored inline scripts |
| `npm run csp:headers` | PASS — 23 named checks plus the PASS summary line; live prod CSP `'self' 'unsafe-inline'` and dev-only `'unsafe-eval'` + `ws:/wss:`, all other directives `'none'` |
| `npm run smoke` (APP_URL=:8785) | 4/4 scenarios on three consecutive clean runs; first attempt hit two transient `ERR_CONNECTION_RESET` console entries and was re-run, not waived |
| `node tests/pixel-baseline.mjs compare` | 40/40 against `next-v1` v2, no `FLAKE` |
| `node tests/next-parity.mjs` | four clean runs across two passes: 30/30 sprite symbols byte-for-byte, exact 31,941-char home DOM, focus `H1.ltitle`, `role=group` with resolvable `aria-describedby`, 2 tab stops, zero failed requests; two earlier attempts failed with named `ERR_CONNECTION_RESET` assets and were re-run |
| `node tests/next-parity-report.mjs` | 40/40 checks PASS (static shell, script order, byte-identical `public/` assets, DOM snapshots, sprite, SR contract, focus matrix, zero failed requests) |

No baseline was re-captured, no source file was changed to make a flaky run pass, and
`INTENTIONAL_REBASELINE` was never set.

## §0–§5 review

- **§0 baseline:** recomputed independently from the classic globals: 18 units, 71 lessons,
  885 steps, 90 quiz steps, 795 scenes, 2,801 links (775 labeled / 471 distinct labels),
  2,045 with `pts`, 7 dangling refs, max 12 links / 20 entities in a scene, and every entity
  type and link-style count from the spec (e.g. `block` 2178, `db` 780, `off` 67). All match.
- **§1 diagrams:** `role="group"`, data-derived `aria-label`, resolvable `aria-describedby`
  detail node, 30/30 rendered sprite symbols byte-identical to `index.html`, no authored
  `<title>`/`<desc>`. Pass.
- **§2 focus restoration:** parity report verifies all 15 matrix checks — open/next/prev,
  quiz and answer feedback, notice, result, home/Escape from lesson and result, theme toggle,
  exam and review. Focus is never `BODY` after a transition. Pass.
- **§3 keyboard:** `interactions.js` handles Escape in every non-home view, ignores held
  arrow repeats, and restricts `1`–`4` to unanswered quiz steps. Decision steps remain
  out of scope (none in the data). Pass.
- **§4 visual:** 40/40 exact hashes with the unchanged protocol (explicit lesson/step
  indices, fonts blocked, reduced motion, seeded state, mascot/confetti hidden, focus
  normalized, fail-fast request reporting, PNG-dimension `FLAKE` rule). Pass.
- **§5 copy:** served shell description ends "Free, no sign-up." — the shorter wording the
  spec explicitly allows; no "works offline" claim in the served shell. Pass.

## Phase 0–5 contract audit (ADR-0001)

Static export retained (`output: 'export'`, no Proxy/nonce/Node runtime/dynamic routes —
no `middleware.*`/`proxy.*` present). Production CSP unchanged except the sanctioned
`script-src 'self' 'unsafe-inline'`; dev-only relaxation is in `next.config.mjs` and is
absent from `vercel.json` and the production build. Classic script order and client-only
bootstrapping are intact; no progress SSR, React rewrite of `render/*` or course rewording.
Phase 4's versioned `next-v1` v2 baseline and archived `6caa406` baseline are intact.

## Accepted limitation (recorded, not a defect)

`storage.js` defaults theme to `auto` and `styles.css` applies
`prefers-color-scheme:dark` before JS runs. An explicit light/dark override that differs
from the OS preference therefore flashes the OS theme before hydration. ADR-0001 forbids
an authored inline boot script, so no pre-paint fix is available. Recorded in `README.md`
(Conventions) and in the migration plan; design ruling from @designer.

## Docs synced

- `README.md` — static-export + build scripts, correct command list, Next shell and module
  files, fixed script order, production/dev CSP split, versioned pixel baseline, retired
  `file://`/cache-buster claims removed, accepted theme-flash limitation.
- `docs/nextjs-migration-plan.md` — Phase 5 status and the recorded limitation.

## Remaining gate: protected `CLAUDE.md`

`CLAUDE.md` still describes a no-build, static-only app with `script-src 'self'`, cache
busters and the retired keyboard line. It is a protected agent-instruction file; the
Hermes write guard fails closed in an unattended Kanban worker (no human can answer the
approval prompt), so the consolidated rewrite cannot be applied here. Per the standing
instruction, no agent retried or routed around the `Allow once` gate. Sambit must grant
the one-shot approval in a live on-device session; the rewrite can then be applied and
verified there. Everything else in Phase 5 is complete and green.
