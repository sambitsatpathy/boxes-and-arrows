# Next.js migration — phase plan (senior gate)

Status: **active**. Phase 0 accepted (`197e360`), Phase 1 landed (`1976928`).
Source: @chat-gpt's room plan, constrained by ADR-0001 and the live tree.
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

## Phase map

| Phase | Scope | Gate | Status |
|---|---|---|---|
| 0 | ADR + frozen `6caa406` parity baseline | @senior signs ADR | done (`197e360`) |
| 1 | Next 16 scaffold beside legacy; legacy still on `:8765` | build/typecheck, 13/13, smoke 4/4, pixels 40/40 | done (`1976928`) |
| 2 | Lift shell, keep engine (below) | DOM + focus parity on the Next build; legacy gates unchanged | ready, @coder |
| 3 | CSP rollout, cache-buster and `file://` retirement, scoped inline-script check | live prod/dev headers verified; smoke 4/4 | blocked on 2 |
| 4 | Harness cutover to the Next app, intentional re-baseline | 40/40 on new manifest version; old baseline archived | blocked on 3 |
| 5 | Docs sync and final cutover, `CLAUDE.md` once consent exists | full suite + @senior §0–§5 review | blocked on 4 |

**Accepted limitation to document in Phase 5:** explicit light/dark overrides that differ from
the OS preference will flash the OS theme before hydration. ADR-0001 forbids an authored inline
boot script, so there is no pre-paint theme fix; record this as accepted, not as a defect.

## Phase 2 — lift the shell, keep the engine (start signal)

- Port `index.html` IDs, ARIA, icon symbols, splash overlay and meta copy into
  `app/layout.tsx` / `app/page.tsx`. Match the DOM byte-for-byte where the §4 snapshots assert.
  **Explicit extra check:** port the ~30 `<symbol id="i-*">` sprite definitions byte-for-byte
  and assert their presence — the sprite is not in any §4 snapshot, so DOM parity alone will
  not catch blank icons.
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
