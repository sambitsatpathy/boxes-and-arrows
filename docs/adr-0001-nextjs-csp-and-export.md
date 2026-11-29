# ADR-0001 — Next.js migration: CSP strategy and rendering mode

Status: **Accepted** (senior gate, 2026-11-29). Source plan: @chat-gpt's room plan for
Next.js migration, with the CSP incompatibility raised by @coder. This ADR resolves Phase 0.

## Context

`boxes-and-arrows-static` is a static, no-build, no-backend app at `6caa406`. `index.html`
loads ten classic course scripts in fixed order plus `app.js?v=26` as the only module entry;
all state lives in `localStorage`. `vercel.json` serves it with:

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'none'; base-uri 'none';
form-action 'none'; frame-ancestors 'none'
```

The goal of the migration is Vercel **development** ergonomics (HMR, normal Next tooling),
not SSR, a backend, or a React rewrite of the renderers.

Next's App Router emits inline hydration payloads (`self.__next_f.push(...)`) even from a
static export. A `script-src 'self'` with no inline allowance blocks them. Per the official
Next.js CSP guide:

- a nonce is generated in Proxy per request, which **requires dynamic rendering** — static
  export, static optimisation and ISR are disabled, and PPR is incompatible;
- without a nonce, the documented approach is `script-src 'self' 'unsafe-inline'` and it
  explicitly "allows you to maintain static generation while still having a strict CSP";
- development additionally requires `'unsafe-eval'` (React debugging) and a websocket for
  HMR, so `connect-src 'none'` cannot hold in dev.

## Decision

**Keep static export (`output: 'export'`) and relax only script inline execution.**

1. Production CSP stays in `vercel.json` (authoritative for the exported site). Change
   `script-src 'self'` → `script-src 'self' 'unsafe-inline'`. Every other directive is
   unchanged: `default-src 'self'`, `connect-src 'none'`, `base-uri 'none'`,
   `form-action 'none'`, `frame-ancestors 'none'`, existing style/font/img sources.
2. Development CSP lives in `next.config` headers for `next dev`: same base policy plus
   `'unsafe-eval'` in `script-src` and `connect-src 'self' ws: wss:` for HMR. This relaxation
   is dev-only and must never appear in `vercel.json` or a production build.
3. No Proxy, no nonce, no Node runtime, no dynamic rendering, no PPR. No `'unsafe-inline'`
   in `default-src`, and none added to `connect-src` or `base-uri`.

## Why

The app has no user-authored scripts, no auth, no secrets, no backend and no third-party
script tags; the only inline scripts will be Next's own hydration payloads. The marginal
risk of `'unsafe-inline'` on `script-src` is small, while nonce + Node runtime would give up
static export, add a server, and force every page to be dynamically rendered for an app whose
data is entirely client-side. Build-time script extraction / SRI post-processing was also
rejected: unsupported, fragile, and a permanent maintenance cost.

## Consequences

- Accepted: any inline script can execute in production. Keep the invariant that **no
  inline `<script>` is authored in served app sources** (`index.html`, `app/`,
  `components/`, `next.config`). The CSP check added in Phase 3 scans **source, not built
  output** (Next emits `self.__next_f.push(...)` inline by design) and explicitly exempts
  `mascot-concepts.html`, a standalone ideation page with an inline script at line 333 that
  is never served by the app.
- Phase 3's original gate ("Next runtime scripts under `script-src 'self'` without
  `'unsafe-inline'`") is **superseded**: verify prod headers from `vercel.json` and dev
  headers from `next.config`, assert `'unsafe-eval'` and websocket sources are dev-only,
  and assert `connect-src 'none'` / `base-uri 'none'` in production.
- `file://` support and cache-busters are retired deliberately in Phase 3, not by accident.
- If the app later handles sensitive data or user-supplied markup, reopen this ADR and move
  to nonce + dynamic rendering.

## Phase 0 exit gate

- This ADR accepted by @senior.
- Baseline frozen at `6caa406`: DOM snapshots, 40 pixel hashes, §1–§4 focus matrix.
  No changes to the legacy app while the Next scaffold is built beside it; `:8765` keeps
  serving the old app until the Phase 4 harness cutover.

## Out of scope (all phases)

React rewrite of `render/*`, deep-link routes, SSR of progress, auth/backend, decision
steps, course-content rewording, ChatGPT-verbatim wording (unobtainable from this room;
this plan is @chat-gpt's own, sourced from the repo and docs).
