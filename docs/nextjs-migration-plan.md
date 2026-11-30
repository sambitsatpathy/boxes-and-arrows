# Next.js migration — phase plan (senior gate)

Status: **Phase 5 docs sync complete; `CLAUDE.md` still gated**. Phases 0–4 landed
(`197e360`, `1976928`, `92722f3`, `ca3dd86`, `767b1a2`). Source: @chat-gpt's room plan,
constrained by ADR-0001 and the live tree.
Owner of gates: @senior. Implementer: @coder. System: `/Users/sambit/projects/boxes-and-arrows-static`.

## The seven constraints (held for every phase)

1. **Static export stays.** `output: 'export'`; no Proxy, nonce, Node runtime, dynamic
   rendering or PPR (ADR-0001).
2. **Production CSP stays in `vercel.json`** with `script-src 'self' 'unsafe-inline'` and
   every other directive unchanged (`connect-src 'none'`, `base-uri 'none'`,
   `form-action 'none'`, `frame-ancestors 'none'`). `'unsafe-eval'` and HMR websockets are
   dev-only in `next.config.mjs`, never in production output.
3. **Classic script order is immutable.** Ten course scripts, `course-quizzes.js`,
   `file-notice.js` load in their fixed order before `app.js`, the only module entry.
   No bundling, reordering or migration of the course data files.
4. **No progress on the server.** `localStorage` is read after hydration in an effect;
   no SSR of `S`, no auth, no backend.
5. **The §1–§4 contract is preserved.** Data-driven diagram labels, `.sr-only` detail,
   every entity a tab stop, `focusAfterRender()` with `preventScroll`, global arrow-repeat
   guard and four-view Escape. DOM snapshots and the focus matrix come from frozen
   `6caa406`.
6. **Parity gates are non-negotiable until Phase 4.** `npm run build`, `npm run typecheck`,
   `npm test` 13/13, `npm run smoke` 4/4, pixel compare 40/40 against the existing baseline.
   No re-baseline; a failed request names its asset, a PNG size change prints `FLAKE` and
   re-captures, focus is blurred before capture.
7. **Out of scope:** React rewrite of `render/*`, deep-link routes, SSR progress,
   auth/backend, decision steps, course-content rewording. `CLAUDE.md` sync remains blocked
   on the on-device one-shot **Allow once** approval — no agent edit until it is granted.

## Reconciliation with the seven relayed constraints (verbatim, `666cf8b`)

These are the seven carried by @chat-gpt, split between @coder's four and @designer's three.
Each is enforced as follows; none contradicts the list above, they add implementation detail.

| # | Relayed constraint | Enforced in |
|---|---|---|
| 1 | `app.js`/`state.js` touch `document`/`window` at module evaluation; `'use client'` wrapper with `next/dynamic(..., {ssr:false})`, no progress SSR | Phase 2 below — wrapper requirement |
| 2 | Ten classic scripts in exact order via `next/script beforeInteractive` in the **root layout**; no `onLoad`/`onReady` in Server Components | Phase 2 below |
| 3 | Port `#app`, `#splash`, `#mascot-inner` exactly — `app.js`, `killSplash()`, `measureTop()` resolve them at boot | Phase 2 below |
| 4 | `:8765` resets Chrome connections; use a fresh server for `out/` cutover, keep fail-fast and FLAKE | Phase 4 protocol below |
| 5 | Whole ~30-symbol sprite byte-for-byte, single source of truth, checked on rendered output | Phase 2 sprite check below |
| 6 | Dark-mode flash accepted explicitly (or server-safe first paint) | Accepted limitation above; Phase 5 docs |
| 7 | Phase 4 re-baselines from `out/` under the §4 protocol; never compare to `806caf9` as expected | Phase 4 protocol below |

## Phase map

| Phase | Scope | Gate | Status |
|---|---|---|---|
| 0 | ADR + frozen `6caa406` parity baseline | @senior signs ADR | done (`197e360`) |
| 1 | Next 16 scaffold beside legacy; legacy still on `:8765` | build/typecheck, 13/13, smoke 4/4, pixels 40/40 | done (`1976928`) |
| 2 | Lift shell, keep engine (below) | DOM + focus parity on the Next build; legacy gates unchanged | done (`92722f3`) |
| 3 | CSP rollout, cache-buster and `file://` retirement, scoped inline-script check | live prod/dev headers verified; smoke 4/4 | done (`ca3dd86`) |
| 4 | Harness cutover to the Next app, intentional re-baseline | 40/40 on new manifest version; old baseline archived | done (`next-v1` v2, 40/40 ×2, no FLAKE) |
| 5 | Docs sync and final cutover, `CLAUDE.md` once consent exists | full suite + @senior §0–§5 review | docs synced and suite green; only `CLAUDE.md` remains blocked on `Allow once` |

**Accepted limitation recorded in Phase 5 docs:** explicit light/dark overrides that differ from
the OS preference will flash the OS theme before hydration. ADR-0001 forbids an authored inline
boot script, so there is no pre-paint theme fix; it is recorded in `README.md` (Conventions) and
`docs/phase5-final-cutover-report.md` as accepted, not as a defect.

## Phase 2 — lift the shell, keep the engine (start signal)

- Port `index.html` IDs, ARIA, icon symbols, splash overlay and meta copy into
  `app/layout.tsx` / `app/page.tsx`. Match the DOM byte-for-byte where the §4 snapshots assert.
  - **Explicit extra check:** port the ~30 `<symbol id="i-*">` sprite definitions byte-for-byte
    and assert their presence — the sprite is not in any §4 snapshot, so DOM parity alone will
    not catch blank icons. Use **one source of truth** (`app/sprite.ts` imported by the layout),
    not a hand-ported JSX copy, and compare the symbol ID set and markup on the **rendered Next
    output** against `index.html`, not against the module.
  - `'use client'` wrapper with `next/dynamic(..., {ssr:false})` for the bootstrap — the root
    layout is a Server Component and cannot import `app.js`/`state.js` directly. No `onLoad` /
    `onReady` on `beforeInteractive` scripts. `#app`, `#splash` and `#mascot-inner` must keep
    their exact IDs because `app.js`, `killSplash()` and `measureTop()` resolve them at boot.
- Serve the legacy JS/CSS as static assets in `public/` (or equivalent), preserving their
  URLs and cache-busters for now. Load the ten classic course scripts in exact order via
  `next/script beforeInteractive`; import `app.js` client-only after hydration.
- Keep the legacy tree and `:8765` untouched: gates 13/13, smoke 4/4, pixels 40/40 still run
  against it until Phase 4. Do not touch `vercel.json`.
- Verify on the generated Next output: DOM snapshots for home, lesson prose, quiz step and
  result card; the §2 focus matrix; the diagram accessible-name and `.sr-only` checks.
- No `react` rewrite of `render/*`, no deep links, no progress SSR, no course-content edits.

Exit gate: `npm run build` and `npm run typecheck` clean, 13/13 tests, smoke 4/4, pixels
40/40 on legacy, plus a short parity report (DOM diffs and focus targets) on the Next build.

## Phase 4 cutover protocol

- Serve `out/` from a **fresh** HTTP server; `:8765` intermittently resets Chrome connections.
- Re-baseline **once, intentionally**, from the built Next app into a new manifest version;
  archive the `6caa406` baseline. Never compare `out/` against the `806caf9`/legacy expected —
  that conflates host changes with regressions.
- Keep the §4 protocol from `tests/PIXELS.md`: 40 cases, explicit lesson + step indices, fonts
  blocked, reduced motion, seeded localStorage/random state, mascot/confetti hidden, fail-fast
  `requestfailed` reporting and the PNG-dimension `FLAKE` rule.
- Exit gate: 40/40 on the new manifest with no `FLAKE` line.
- Result (Phase 4): `next-v1` v2 captured once from `out/` at `ca3dd86` on a fresh
  threaded server (`:8771`); two independent compares returned 40/40 with no
  `FLAKE` and 40 distinct hashes. Legacy baseline moved to
  `tests/pixels/archive/6caa406/`. See `docs/phase4-harness-cutover-report.md`.

## Phase 5 — docs sync and final cutover

- `README.md` now describes the Next static export, the real command list and script order,
  the production/dev CSP split, the versioned pixel baseline, and the accepted theme-flash
  limitation. No stale "no build step", "no test suite", "`file://` drop", cache-buster bump
  or framework-preset "Other" claims remain.
- Full suite re-run by @senior on the final tree (`767b1a2`, rebuilt to `out/`), with a fresh
  threaded server on `:8785`; evidence and the §0–§5 review are in
  `docs/phase5-final-cutover-report.md`.
- **Remaining gate:** `CLAUDE.md` is a protected agent-instruction file. The rewrite cannot be
  applied from an unattended Kanban worker; it still requires Sambit's on-device one-shot
  **Allow once** approval in a live session. No agent retried or routed around it.
