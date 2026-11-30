# Phase 3 — CSP rollout and `file://` retirement (gate report)

Status: **implemented and verified** on `main` after Phase 2 (`92722f3`).
Constrained by ADR-0001 and the senior sync on task `t_610aa15d`.

## What changed

1. **Production CSP** — `vercel.json` now serves
   `script-src 'self' 'unsafe-inline'`; every other directive is byte-for-byte
   unchanged (`default-src 'self'`, `style-src` with Google Fonts, `font-src`,
   `img-src`, `connect-src 'none'`, `base-uri 'none'`, `form-action 'none'`,
   `frame-ancestors 'none'`). No `'unsafe-eval'`, no `ws:`/`wss:`.
2. **Development CSP** — unchanged in `next.config.mjs`, still behind
   `NODE_ENV === "development"`: adds `'unsafe-eval'` and
   `connect-src 'self' ws: wss:`. Production config has no `headers()` at all.
   `output: 'export'` is unchanged.
3. **Scoped inline-script invariant** — new `tests/csp-inline-script.mjs`
   (`npm run csp:check`). Scans source only: `index.html`, `app/`,
   `components/` (when present) and `next.config.mjs`. It never scans `out/`,
   `.next/`, `node_modules/`, `tests/` or `docs/`, so Next's authored-by-design
   `self.__next_f.push(...)` hydration payloads cannot fail it. An authored
   inline `<script>` is an opening tag with no `src`; the check reports file and
   line and exits 1. `mascot-concepts.html` is an **explicit, reported**
   exemption (standalone ideation page, inline `<script>` at line 333, never
   served by the app).
   - Discriminating check proven: a planted `app/__csp_probe.tsx` containing
     `<script>alert(1)</script>` made the gate FAIL at that line; after removal
     it PASSes.
4. **Cache-busters retired deliberately** — all `?v=N` query strings removed
   from the 11 served URLs in `index.html` and `app/layout.tsx`, from
   `app/AppModule.tsx`, from every module import specifier in the legacy source
   and its `public/` copies (85 occurrences across 23 files), and from the
   asset list / script-order regex in `tests/next-parity-report.mjs`. The
   `?v=`-stripping Node loader is retained as a harmless no-op so `npm test`
   stays unchanged. Classic script order is otherwise untouched: ten course
   bundles, then `course-quizzes.js`, then the `app.js` module entry.
5. **`file://` notice retired deliberately** — `file-notice.js` and
   `public/file-notice.js` deleted and their script tags removed from both
   entry documents. README now states that `file://` is unsupported and no
   in-page fallback is shipped. The legacy app is served over HTTP only.

## Gate results (all run on this tree)

| Gate | Result |
|---|---|
| `npm run csp:headers` | **23/23 PASS** — prod strict from `vercel.json`, live prod header probe, live `next dev` header from `http://127.0.0.1:3000/`, `'unsafe-eval'` + websockets dev-only, `connect-src 'none'` / `base-uri 'none'` prod-only |
| `npm run csp:check` | **PASS** — 7 served sources scanned, 1 explicit exemption, 0 authored inline scripts |
| `npm run build` | clean (`next build`, static export, 2 static routes) |
| `npm run typecheck` | clean |
| `npm test` | **13/13** |
| `npm run smoke` (legacy `:8765`) | **4/4** (home, quiz, diagram, result) |
| `APP_URL=:8765 node tests/pixel-baseline.mjs compare` | **40/40** against the frozen baseline, no re-baseline |
| `node tests/next-parity-report.mjs` (fresh `:8768` server on `out/`) | **40/40**, sprite byte parity 30/30, no failed requests; report regenerated |

There is no Vercel deployment URL or CLI configured for this repo, so "live
prod" is verified by applying the authoritative `vercel.json` headers to a real
local HTTP response and reading them back, exactly as Vercel would; the dev
header is read from a running `next dev` server. `next dev` prints
"Specified 'headers' will not automatically work with 'output: export'" — that
is expected and is precisely why production CSP lives in `vercel.json`, not in
the exported output.

## Deliberately out of scope / still open

- `CLAUDE.md` still describes `file-notice.js` and "open index.html directly".
  Its sync is blocked on the on-device one-shot **Allow once** approval
  (migration plan constraint 7); no agent edit was made.
- The Phase 4 harness cutover and intentional pixel re-baseline remain next.
  This phase kept the legacy gates on `:8765` and did not re-baseline.
