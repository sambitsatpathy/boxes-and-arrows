# Boxes & Arrows

A mobile-first, no-backend course for learning system design — **71 step-by-step lessons**
across **18 units**, drawn as boxes and arrows, with Duolingo-style quick-check quizzes,
XP, hearts, streaks and a spaced **Review** mode.

- **40 lessons** rebuilt from the [designed-to-scale](https://designed-to-scale.vercel.app/) course.
- **Unit 10 · Design Judgement** (3 lessons) — synthesis lessons from the daily learning-drip series.
- **Units 11–12 · Networking & the Edge / Patterns & Data Modelling** (10 lessons) — grounded in
  [karanpratapsingh/system-design](https://github.com/karanpratapsingh/system-design),
  [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) and
  [ByteByteGoHq/system-design-101](https://github.com/ByteByteGoHq/system-design-101).
- **Unit 13 · Build the Giants: Messaging** (3 lessons) — WhatsApp, Discord's message store
  and the journey of a Slack message, grounded in the system-design-101 guides.
- **Unit 14 · Build the Giants: Media** (3 lessons) — YouTube's upload pipeline, live
  streaming and the four ways Netflix caches, grounded in the system-design-101 guides.
- **Unit 15 · Build the Giants: Social & Mail** (3 lessons) — Twitter's For You funnel and
  service architecture, the end-to-end journey of an email, and Reddit's core architecture,
  grounded in the system-design-101 guides.
- **Unit 16 · Build the Giants: Mobility & Commerce** (3 lessons) — Uber’s API layer and
  proximity search, Airbnb’s monolith-to-services migration, and e-commerce plus Brazil builds,
  grounded in the system-design-101 guides.
- **Unit 17 · Build the Giants: Payments** (3 lessons) — designing a payment system, UPI in
  India, and avoiding double payment, grounded in the system-design-101 payment guides.
- **Unit 18 · Build the Giants: Search & Maps** (3 lessons) — how search engines crawl, index
  and rank, a simplified Google Maps design, and Google Docs' collaborative editing pipeline,
  grounded in the system-design-101 search, maps and docs guides.

Everything runs in the browser: no backend, no AI service and no server-side progress.
Progress is stored in `localStorage`. Next.js builds the app as a **static export**
(`out/`), and a full regression suite guards DOM, focus, CSP and pixel parity.

## Files

The legacy static tree remains the source of truth for course data and rendered markup.
`app/` is the Next shell that serves it; `public/` holds byte-identical static copies.

- `app/layout.tsx`, `app/page.tsx` — Next shell: meta, splash, SVG sprite and the classic
  scripts in fixed order via `next/script beforeInteractive` (no callbacks).
- `app/AppBoot.tsx`, `app/AppModule.tsx` — client-only bootstrap; `app.js` is injected after
  hydration, never bundled and never server-rendered.
- `app/sprite.ts` — single source of truth for the ~30 `<symbol id="i-*">` definitions.
- `index.html` — original static shell, kept as the parity/DOM fixture source.
- `styles.css` — all styling (mobile-first, light/dark). Unit accents are `--u1` … `--u18`.
- `course.js` — the core course data as plain globals: `COURSE_UNITS` (9 units) and
  `COURSE_LESSONS` (40 lessons, 445 steps). Each step carries `short`, `chapter`,
  `title`, `body`, `callout`, `changes` and a `scene` (entities + links for the diagram).
- `course-judgement.js` — unit 10, **Design Judgement** (3 lessons, 24 steps).
- `course-enhance.js` — units 11–12, **Networking & the Edge** and **Patterns & Data Modelling**
  (10 lessons, 80 steps).
- `course-unit13.js` — unit 13, **Build the Giants: Messaging** (3 lessons, 41 steps).
- `course-unit14.js` — unit 14, **Build the Giants: Media** (3 lessons, 44 steps).
- `course-unit15.js` — unit 15, **Build the Giants: Social & Mail** (3 lessons, 42 steps).
- `course-unit16.js` — unit 16, **Build the Giants: Mobility & Commerce** (3 lessons, 44 steps).
- `course-unit17.js` — unit 17, **Build the Giants: Payments** (3 lessons, 39 steps).
- `course-unit18.js` — unit 18, **Build the Giants: Search & Maps** (3 lessons, 42 steps).
- `course-quizzes.js` — the quiz bank (`QUIZ_BANK`, 90 questions) plus one or two "Quick check"
  steps injected into every lesson before its recap. Also feeds Review mode.
- `app.js` — module bootstrap/orchestration entry only (`type="module"`), injected after
  hydration; no longer the whole app in one IIFE.
- `storage.js`, `state.js`, `diagram.js`, `quiz.js`, `interactions.js`, `util.js`, `render/*` —
  ES modules extracted from the former monolithic `app.js`.
- `file-notice.js` — retired in Phase 3; do not reintroduce it.
- `mascot-concepts.html` — retired (commit `367f19f`); do not reintroduce it.
- `vercel.json` — pins the Vercel build (`npm ci`, `npm run build`, output directory `out`,
  no framework preset) plus the production CSP (`script-src 'self' 'unsafe-inline'`).
- `next.config.mjs` — `output: 'export'`; CSP relaxation (`'unsafe-eval'`, HMR websockets) is dev-only.
- `docs/nextjs-migration-plan.md`, `docs/adr-0001-nextjs-csp-and-export.md` — migration
  contract and the accepted static-export/CSP decision.
- `tests/PIXELS.md`, `tests/pixels/` — 40-case pixel baseline protocol and manifest.

The course files all push onto the same `COURSE_UNITS` / `COURSE_LESSONS` globals and
load **before** `app.js`, so the app renders every unit with no per-unit code.

## Run locally

```sh
npm install
npm run dev          # Next dev server (HMR; dev-only CSP relaxation)
npm run build        # static export into out/
npm run start        # python3 http.server on :3000 serving out/
```

Opening `index.html` via `file://` is not supported. Phase 3 retired the
`file-notice.js` fallback and the cache-busting query strings deliberately —
serve over HTTP. The ten classic scripts (including `course-quizzes.js`) and the
`app.js` module keep their fixed load order, declared in `app/layout.tsx` and mirrored in
`index.html`. Deploy the exported `out/` as a static site. On Vercel, `vercel.json` sets the
install/build commands and `outputDirectory: "out"` explicitly — without it an "Other"
project defaults to `public/`, which has no `index.html` and returns 404. Vercel also blocks
commits whose git author email is not linked to a GitHub account with access to the project.
No server, runtime or backend is needed.

Checks (full suite):

```sh
npm run build                          # static export, 3/3 prerendered pages
npm run typecheck                      # tsc --noEmit
npm test                               # 13 tests
npm run smoke                          # 4 rendered-HTML fixtures against out/
node tests/pixel-baseline.mjs compare  # 40-case §4 pixel gate against out/
npm run csp:check                      # no authored inline <script> in served sources
npm run csp:headers                    # prod/dev CSP plus live dev headers
node tests/next-parity.mjs             # DOM/focus/sprite parity on out/
node tests/next-parity-report.mjs       # 40/40 shell, script-order and parity assertions
```

`tests/smoke.mjs` and `tests/pixel-baseline.mjs` default to a fresh threaded server
at `http://127.0.0.1:8771/` serving `out/`; `tests/next-parity.mjs` and
`tests/next-parity-report.mjs` default to `http://127.0.0.1:8768/`. `APP_URL` overrides
the default for all four harnesses. Do not use the retired `:8765` host, which resets
Chrome connections. The active pixel baseline is versioned `next-v1` v2 in
`tests/pixels/manifest.json`; the legacy `6caa406` baseline is archived under
`tests/pixels/archive/6caa406/`. See `tests/PIXELS.md` for the capture protocol.

## Content source

- Units 1–9: lesson text and diagram scenes extracted from the deployed designed-to-scale
  bundle (`assets/index-BeXJu_A0.js`). If the upstream course changes, re-run the extraction
  rather than hand-editing `course.js`.
- Unit 10: written for the daily learning-drip series (guarantees, consistency, scaling).
- Units 11–12: written from the three reference repos above — TCP/UDP, DNS, proxies, API
  gateway/BFF, idempotency, circuit breakers, backpressure, event sourcing/CQRS,
  normalization/denormalization, geohashing/quadtrees.
- Unit 13: written from the ByteByteGo messaging guides — login/presence, sequencing and
  message stores, sync queues, receipts, groups, E2E, Discord's storage evolution and
  Slack's five-server delivery path. Guide URLs are credited in each lesson body.
- Unit 14: written from the ByteByteGo media guides — YouTube's 500+ hours/min upload
  pipeline and VCUs, live streaming's encode/segment/CDN path, and the four roles EVCache
  plays in Netflix's architecture. Guide URLs are credited in each lesson body.
- Unit 15: written from the ByteByteGo social and mail guides — the five-stage For You
  recommendation funnel, the 2022 timeline service graph, the MUA/MTA/MDA journey of an
  email, and Reddit's CDN, federation, cache and queue architecture. Guide URLs are
  credited in each lesson body.
- Unit 16: written from the ByteByteGo mobility and commerce guides — Uber’s three API-layer
  generations, geohash-based proximity search, Airbnb’s four SOA service roles, the four
  e-commerce business areas and Amazon’s Brazil build system. Guide URLs are credited in
  each lesson body.
- Unit 18: written from the ByteByteGo search, maps and docs guides — the crawl/index/serve
  pipeline plus the browser's cache → DNS → TCP → render journey, a three-part Maps design
  (location pings, cached tiles, geocode → top-K paths → time estimates → ranking), and the
  WebSocket → queue → transform pipeline behind collaborative editing. Guide URLs are
  credited in each lesson body.

## Conventions

- Course globals load before `app.js`; keep the classic script order in both
  `app/layout.tsx` (`beforeInteractive`) and `index.html`:
  `course.js` → `course-judgement.js` → `course-enhance.js` → `course-unit13.js` →
  `course-unit14.js` → `course-unit15.js` → `course-unit16.js` → `course-unit17.js` →
  `course-unit18.js` → `course-quizzes.js` → `app.js` (module, after hydration).
  `public/` copies must stay byte-identical to the root originals.
- Cache-busting `?v=` queries were retired in Phase 3; do not reintroduce them.
  Rebuild (`npm run build`) after editing an asset so `out/` is refreshed.
- Adding a unit: push a unit object onto `COURSE_UNITS`, add its lessons to `COURSE_LESSONS`,
  and define its `--uN` accent in `styles.css` (light + both dark blocks).
- Production CSP lives in `vercel.json`: `script-src 'self' 'unsafe-inline'` (Next's
  static-export hydration payloads need inline execution); `connect-src`, `base-uri`,
  `form-action` and `frame-ancestors` remain `'none'`. No authored inline `<script>` in
  served sources; `npm run csp:check` enforces this (no file exemptions remain).
  `'unsafe-eval'` and HMR websockets are dev-only
  in `next.config.mjs` and must never reach production.
- Persistence is `localStorage` only, under `boxes-and-arrows-v3` (progress, XP, hearts,
  streak, quiz answers) and `boxes-and-arrows-theme` (colour theme). Theme defaults to
  `auto`. **Accepted limitation:** an explicit light/dark override that differs from the
  OS preference flashes the OS theme before hydration; ADR-0001 forbids an authored
  inline boot script, so there is no pre-paint fix. This is accepted, not a defect.

## Quizzes & gamification

- Every lesson ends with one or two **Quick check** steps (`chapter:"quiz"`), injected by
  `course-quizzes.js` just before the recap. A quiz step can't be skipped: the Next button
  stays disabled until an answer is picked, then shows immediate feedback (correct/incorrect
  plus a one-line why).
- **XP**: +10 per correct answer. **Hearts**: start at 5, −1 per wrong answer, +1 per completed
  lesson and per correct review answer. At 0 hearts the app diverts to Review until you refill.
- **Mascot**: Boxy, an inline-SVG box character, peeks in from the bottom-right for ~2.4s on every
  answer (happy hop + sparks on correct, wobble + sweat on wrong). It lives in `.mascot-dock`, a
  sibling of `#app` in the shell (`app/layout.tsx`, mirrored in `index.html`), so step
  re-renders cannot remove it. `answer()` in `app.js`
  calls `mascotReact(ok)`; `renderStep()`/`renderHome()` call `mascotHide()`. The dock is
  `pointer-events:none`, uses the same theme tokens as the rest of the app, and inherits the global
  reduced-motion rule.
- **Streak**: one day counted per day with a completed lesson.
- **Review** (home button): a 10-question spaced session drawn from lessons you have done
  (all lessons if none yet), with its own answer store so it always re-asks.
