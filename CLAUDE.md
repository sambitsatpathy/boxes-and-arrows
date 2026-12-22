# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Boxes & Arrows is a no-backend course app for learning system design, built with **Next.js
as a static export** (`output: 'export'` → `out/`). Everything runs in the browser: a home
"course map" of units, and a step-by-step lesson walker where each step is a short
walkthrough with a boxes-and-arrows SVG diagram. Units are gated by a **section exam** (pass
at 70%) that unlocks the next unit. Progress is stored in `localStorage`. There is no
server, no AI service and no Node runtime in production.

Next is only the shell (document, splash, SVG sprite, script loading). The course engine is
the original vanilla JS — classic course-data scripts plus the `app.js` ES module — and it is
**not** bundled or rewritten in React (ADR-0001, `docs/nextjs-migration-plan.md`). There is a
full regression suite (see Commands). Current content: **18 units / 71 lessons / 905 steps**,
with 110 inline quiz steps (plus 238 held-out exam questions, 9-18 per unit; every question carries a goal tag), 795 diagram scenes and 2,801 links (2,045 of them with authored `pts`).

## Roadmap

Planned work lives in **`docs/ROADMAP.md`**, the tracker for the multi-session improvement plan. Read it at
the start of every session, work one item at a time, and update the item's status and the session log before
you finish. Do not start an item whose dependencies are not Done.

## Commands

```sh
npm ci                # install (Vercel runs this too)
npm run dev           # next dev with HMR; dev-only relaxed CSP from next.config.mjs
npm run build         # static export into out/ (3 prerendered pages)
npm run start         # python3 http.server on :3000 serving out/ (build first)
npm run typecheck     # tsc --noEmit
```

Opening `index.html` directly or via `file://` is **not supported** — serve over HTTP. The
root `index.html` is only the parity/DOM fixture source and is never deployed.

Syntax-check all scripts (course files + module files):

```sh
for f in *.js render/*.js; do node --check "$f"; done
```

Regression gates (run `npm run build` first; the browser harnesses test `out/`):

```sh
npm test                               # node --import ./tests/register.mjs --test tests/*.test.mjs — 148 tests
npm run csp:check                      # no authored inline <script> in served sources (source scan, not out/)
npm run csp:headers                    # prod CSP from vercel.json + dev-only relaxation; needs `npm run dev` on :3000
npm run smoke                          # 5 structural HTML fixtures against out/ (APP_URL, default :8771)
node tests/pixel-baseline.mjs compare  # 40 exact pixel baselines, "next-v1" v2 (APP_URL, default :8771)
node tests/next-parity.mjs             # DOM/focus/sprite parity against out/ (APP_URL, default :8768)
npm run phone                          # phone layout gate, 320/360/390/430px (APP_URL default :8771, CHROME_PATH)
node tests/next-parity-report.mjs      # 40 shell, script-order, public/-copy and parity assertions
```

The smoke / pixel / parity harnesses need a server already serving `out/` at `APP_URL`
(e.g. `python3 -m http.server 8771 --directory out`, or `npm run start` with
`APP_URL=http://127.0.0.1:3000/`). Do not use the retired `:8765` host. `tests/PIXELS.md` has
the capture protocol; the legacy `6caa406` baseline is archived in `tests/pixels/archive/`.

**Editing rule — root files are the source, `public/` is a copy.** Next serves static assets
from `public/`, which must stay **byte-identical** to the root originals (checked by
`next-parity-report.mjs`). After editing any root `*.js`, `render/*.js`, `styles.css` or
`favicon.svg`, sync and rebuild:

```sh
for f in *.js render/*.js styles.css favicon.svg; do cp "$f" "public/$f"; done
npm run build
```

Entry assets (styles.css, app.js, favicon.svg) AND every classic course script
(course*.js) carry a `?v=` version (`ASSET_VERSION` in `app/layout.tsx`, mirrored in
`app/AppModule.tsx` and `index.html`) — bump ASSET_VERSION whenever any of those files
change, content scripts included (R14: stale cached stylesheet rendered Nodo as an
oversized black silhouette; R11: stale cached course-unit*.js hid new summaries and
search results). Other CSS/JS revalidates via the
`Cache-Control: public, max-age=0, must-revalidate` headers in `vercel.json`. Nodo's SVG
also carries presentation-attribute fallbacks and intrinsic width/height, so stale CSS
alone can never blacken or blow it up again.
Keep this file in sync with any structural change; it is the primary context future agents get.

## Deployment (Vercel)

`vercel.json` pins the build so it does not depend on the dashboard preset:
`"framework": null`, `"installCommand": "npm ci"`, `"buildCommand": "npm run build"`,
`"outputDirectory": "out"`, plus `cleanUrls` and the security headers/CSP. Keep the output
directory at `out/`: Vercel's default for an "Other" project with a build script is `public/`,
which has no `index.html` and returns `404 NOT_FOUND` at `/` (this happened once).

- Vercel blocks deployments whose **git author email is not linked to a GitHub account that
  has access to the project** ("GitHub couldn't verify an account for the commit" / "Git
  author … must have access to the project"). Commit with a GitHub-verified email, e.g.
  `git config user.email "<verified address or …@users.noreply.github.com>"`.
- After an Instant Rollback Vercel stops auto-promoting new deployments to the production
  domain; promote the new deployment manually.
- Any static host also works: deploy `out/` after `npm run build`.

## Architecture

**Files and ownership**

- `app/layout.tsx` — the **real page shell** (Server Component): metadata/viewport, Google
  Fonts links, SVG sprite, the `#splash` overlay (outside `#app`), the Nodo mascot dock, the
  noscript fallback, and the eleven classic scripts loaded in fixed order via `next/script`
  `strategy="beforeInteractive"` (no callbacks). `app/page.tsx` renders only an empty
  `<div id="app" />`; the legacy module owns that subtree.
- `app/AppBoot.tsx`, `app/AppModule.tsx` — client-only bootstrap (`dynamic(..., {ssr:false})`):
  after hydration, an effect injects `<script type="module" src="/app.js">`. `app.js` is
  never bundled by Next and never server-rendered.
- `app/sprite.ts` — single source of truth for the ~30 `<symbol id="i-*">` icon definitions
  (byte-identical to the symbols in `index.html`).
- `index.html` — the original static shell, kept only as the parity/DOM fixture source. It is
  **not served**; keep its script order in sync with `app/layout.tsx` anyway.
- `next.config.mjs` — `output: 'export'`, `reactStrictMode`, `agentRules: false`, and the
  **dev-only** relaxed CSP headers (`'unsafe-eval'`, HMR websockets). `tsconfig.json` is the
  Next/TypeScript config (`npm run typecheck`).
- `public/` — byte-identical copies of the root assets (`*.js`, `render/*.js`, `styles.css`,
  `favicon.svg`) that Next serves from the site root. Root files are the source; see the
  editing rule under Commands.
- `styles.css` — all styling (mobile-first, light/dark). Unit accents are CSS vars `--u1` … `--u18`,
  defined in the light `:root`, the `prefers-color-scheme:dark` block, and the
  `:root[data-theme="dark"]` block — update all three when adding a unit.
- `course.js` — core course data as plain globals: `COURSE_UNITS` (the 11 core units, in teaching order) and
  `COURSE_LESSONS` (40 lessons). Unit order, ids and lesson membership are defined **here**, including lessons
  whose text lives in `course-enhance.js` (R7 moved them: Networking & the Edge is unit 2; idempotency, circuit
  breakers and backpressure sit in Reliability; event sourcing in Architecture; normalization and geohashing in
  Data & Storage; Data was split into `data` and `distributed-data`). Prefer re-extraction over hand-editing.
- `course-judgement.js` — unit 12 (Design Judgement, 3 lessons), `course-enhance.js` — lesson data for the 10
  lessons it adds (TCP/UDP, DNS, proxies, API gateway, idempotency, circuit breakers, backpressure, event
  sourcing, normalization, geohashing; it no longer pushes units), `course-unit13.js` — unit 13 (Build the
  Giants: Messaging), through `course-unit18.js` (Search & Maps). Each pushes onto the same globals; each lesson
  credits its ByteByteGo guide URLs in a `.src` body line. **"Next up" callouts name the following lesson**: when
  you move lessons, move whole chains and rewrite the seams (`tests/unit-order.test.mjs` fails otherwise).
- Design studio (R8): `course-studio.js` (classic global `STUDIO_BRIEFS`, loads after `course-unit18.js`; a brief names the
  lesson that unlocks it (`after`) and its reference scene step by `sceneTitle`, never by index, because quiz injection shifts
  indexes), `studio.js` (pure scoring: requirements rank, numbers within ×3, boxes/arrows, three choice stages),
  `studio-run.js` (state-changing actions, `data-act="studio"` + `data-op`), `render/studio.js` (view). Progress is
  `S.studio[briefId]` (additive, cleaned by `cleanStudio` in `storage.js`); finishing awards 30 XP once. No free text in v1. Four briefs (URL shortener, news feed, chat, rate limiter); each boxes stage declares `crowd` (label) and `entry` (the part the crowd talks to). The **blank brief** (`STUDIO_BLANK`, opens after the Whole Systems exam) has no reference: six generic self-check lists, ticks saved in `S.studio.blank.checks`; the learner's one-liner lives only in the `boxes-and-arrows-studio-note` localStorage key, so the progress export never contains it.
- Find, glossary and test-out (R9, popovers R13): `glossary.js` (pure: `GLOSSARY` of ~90 terms, each pointing at the lesson that
  teaches it, plus `searchGlossary` / `searchLessons` / `lookupTerm`; tests check every lesson id), `render/find.js` (view `"find"`; typing
  rewrites only `#find-results`). Inline `<span class="term">` that `lookupTerm` resolves (case, plurals, parentheticals,
  small alias table) renders as a button via `decorateTerms` in `render/lesson.js` and opens a definition card
  (`#term-pop`, `session.termPop`): close button, Esc and outside-click dismiss, teaching-lesson link only when that
  unit is unlocked. Unknown terms stay plain spans. Home has a Search and glossary button and visible Export / Import progress buttons (the
  Shift+E / Shift+I keys remain). **Test out:** a locked section's exam band offers "Test out"; `startExam(ui, true)` sets
  `session.placing`, and passing writes `S.exams[unit] = {passed, placed:true}` plus `{passed:true, placed:true}` for every
  earlier unit with no record. `nextLesson()` skips lessons of `placed` units (they stay open), so Continue lands in the new section.
- `course-quizzes.js` — the quiz bank as a plain global: `QUIZ_BANK`, exposed before `app.js`.
  Feeds the inline "Quick check" steps, the section exams (`examPool`) and Review mode.
- `app.js` — **module bootstrap/orchestration entry only** (`type="module"`, injected after
  hydration by `app/AppModule.tsx`). Wires storage, state, events and renderers; no longer
  contains the whole app. Also owns deep-link history/titles (R15, below).
- Deep links (R15): `router.js` is pure parse/build/resolve for hash routes — `#/` home,
  `#/lesson/<id>`, `#/unit/<id>` (home scrolled to the unit), `#/exam/<unit-id>`,
  `#/glossary/<term-slug>`, `#/search/<query>` (`?q=` accepted), `#/studio[/<brief-id>]`,
  `#/studio/canvas[/<share-data>]` (R18, never locked), `#/napkin[/<share-data>]`
  (R19, never locked), `#/saved` (R20 bookmarks and notes, never locked),
  `#/review`. `app.js` pushes on in-app navigation, replaces while typing a search, applies
  `hashchange` for Back/Forward, boots cold loads from the hash and sets `document.title` per
  route. Locked lessons/units/exams/briefs resolve to the course map plus a notice naming what
  unlocks them — a URL can never bypass progression; test-out carries `history.state.place`
  so a copied exam URL cannot place anyone. Unknown/malformed hashes land home, normalised to
  `#/`. Copy-link buttons (lesson chip row, glossary sheet and entries) use
  `copyDeepLink()` in `util.js` (clipboard, URL toast fallback). Result cards keep the
  lesson/exam/review hash; reload restarts that activity. Entry assets are `?v=r20-saved-fix`.
- `storage.js` — versioned validation, backup-before-save, export/import, theme persistence.
- `state.js` — `UNITS` / `session` / `nextLesson` and derived progress state.
- `diagram.js` — SVG geometry: auto-scale to a 360×258 viewBox, SVG-space boundary intersections,
  authored `pts` and `style` (`off` / `dashed` / `beat` / `cut`), and loud skipping of dangling refs.
- `quiz.js` — quiz step logic: `goNext`, `goPrev`, `startReview`, `answer`.
- Typed questions (R5): a bank entry may carry `kind` (estimate / order / diagram / tradeoff / diagnose), `goal` (index into
  the lesson's `goals[]`) and, for `diagram`, `sceneStep` (the lesson step whose scene is drawn above the choices). Build them
  with `X(kind, goal, q, choices, sceneStep)` and **append** with `QUIZ_BANK[id].push(...)` so saved `lessonId#i` keys never
  move. A miss shows "Goal to revisit" (`goalFor()` in `state.js`) and the result card lists it.
- `srs.js` — pure spaced-review boxes (`record`, `pickReview`, `seedFromQuiz`); `S.srs = {lessonId#i: {box, due, miss?}}`.
  Additive to the v3 save, seeded once from existing answers. `reviewItems`/`reviewDue` in `state.js` feed Review and the home "N due" chip.
  The pool is finished lessons plus boxed questions (held-out once boxed); with neither, the fallback is unlocked
  units only (R13), never the whole course. Pure builder: `reviewPool()` in `state.js`, tested in `tests/r13.test.mjs`.
- Predict-before-reveal (R4): `PREDICT_BANK` at the end of `course-quizzes.js` (lesson id, then exact "Case:" step
  title) attaches `step.predict = {q, choices:[{t,ok,why}]}`. While a prediction is pending, `render/lesson.js` shows
  `predictHTML()` instead of the body and diagram; `predict(i)` / `revealPredict()` in `quiz.js` record the pick in
  `session.predicted` (session-only, ungraded: no XP, hearts or storage). Digits 1-4 answer it like a quiz.
- `interactions.js` — delegated event binding (`data-act`), keyboard handling.
- `util.js` — shared helpers (`esc()` etc.).
- `render/chrome.js`, `render/home.js`, `render/lesson.js`, `render/mascot.js`,
  `render/napkin.js`, `render/saved.js`,
  `render/quiz-view.js`, `render/result.js` — all HTML-string view builders.
- Napkin math (R19): `napkin.js` (pure estimation: 8 clamped inputs, 4 presets, every result
  with its working, summary text, base64url share encoding), `napkin-run.js` (actions, autosave,
  live results-only repaint), `render/napkin.js` (view `"napkin"`). Always open at `#/napkin`;
  a share link loads as a session override (`session.napkinInputs`) and never overwrites the
  saved assumptions in additive `S.napkin` (cleaned by `cleanNapkinState`, export/import included).
- Notes and bookmarks (R20): `saved.js` (pure toggle/note/search/filter logic, caps
  2,000 chars per note and 200 bookmarks/notes), `saved-run.js` (actions, autosave,
  in-place toggle painting, confirm before clearing a note), `render/saved.js`
  (view `"saved"` at `#/saved`, filterable list, Nodo empty state). A bookmark is
  only a pointer: it can be set on a locked lesson from search, but opening still
  respects locks and hearts. Notes are per-lesson plain text in a `<details>`
  textarea on the lesson view, autosaved, escaped wherever shown back, and
  searchable from `#/search` ("Your notes" section). Additive `S.saved`
  (cleaned by `cleanSavedState`, unknown lesson ids dropped when the unit list
  is known, export/import included); home has a Saved button with counts and
  lesson rows show Bookmarked/Note markers.
- `vercel.json` — build/output settings (see Deployment), security headers and the production
  CSP. Keep changes CSP-compatible.
- `docs/` — `nextjs-migration-plan.md` and `adr-0001-nextjs-csp-and-export.md` (the migration
  contract and accepted static-export/CSP decision), `phase2`–`phase5` reports,
  `system-guides-inventory.md` (63 mapped ByteByteGo guides and the unit plan),
  `a11y-visual-nonregression-spec.md` (the a11y + visual contract verified against the app).
- `tests/PIXELS.md`, `tests/pixels/` — 40-case pixel-baseline protocol and manifest.
- `tests/*.test.mjs` (unit tests), `tests/smoke.mjs`, `tests/pixel-baseline.mjs`,
  `tests/next-parity*.mjs`, `tests/csp-*.mjs`, `tests/fixtures/` — regression harness.

Retired — do not reintroduce: `file-notice.js` and `file://` support,
`mascot-concepts.html`. (Cache-busting `?v=` on entry assets was reintroduced in R14
after the stale-stylesheet Nodo incident; see Deployment.)

**Script order matters:** `course.js` → `course-judgement.js` → `course-enhance.js` →
`course-unit13.js` → `course-unit14.js` → `course-unit15.js` → `course-unit16.js` →
`course-unit17.js` → `course-unit18.js` → `course-studio.js` → `course-quizzes.js` → `app.js` (module, injected
after hydration). The ten course files are **classic scripts** that mutate the globals; only
`app.js` is `type="module"` and imports the modules above. Adding a unit = push a unit object
onto `COURSE_UNITS`, add its lessons to `COURSE_LESSONS`, add the file (root **and** `public/`)
to the `CLASSIC_SCRIPTS` list in `app/layout.tsx` before `course-quizzes.js` (and mirror it in
`index.html`), define `--uN` in all three theme blocks in `styles.css`, copy changed files to
`public/`, and run `npm run build` plus the regression gates.

**Data model (course files)**

- `COURSE_UNITS` is an array of `{id, num, title, color, lessons:[{id,title}]}`. `num` is the
  display number; the home page colours a unit with `--uc:var(--u<index+1>)`.
- `COURSE_LESSONS[id]` is `{id, title, summary, minutes, level, goals:[{text,step}], steps:[...]}`.
- Each step: `{short, chapter, title, body:[htmlStrings], callout:{kind,text}|null,
  changes:[strings]|null, scene:{entities,links}|null}`.
  - `chapter` ∈ setup / technique / problem / insight / tradeoff / recap (drives the chip colour).
  - `callout.kind` ∈ insight / tip / warn / next.
  - `body` strings may contain HTML: `<span class="term">`, `<code>`, `<b>`, `<em>`,
    `<ul class="takeaways">`, `<table class="compare">`.
- `scene.entities`: `{k, type, x, y, color, label, sub, tags}`. `type` ∈ device / block / db /
  queue / crowd / zone / panel. `crowd`/`zone` use `x0,x1,y0,y1` instead of `x,y`.
  `panel` entities are rendered as separate cards below the diagram (not inside the SVG).
- `scene.links`: `{from, to, heads, label, pts?, style?}`. `heads` ∈ end / both. Every
  `from`/`to` must match an entity `k` in the same scene. `pts` (2,045 authored) are trimmed to
  the boundary of each box in SVG space; `style` ∈ off / dashed / beat / cut. Seven dangling
  refs are invalid and skipped loudly, never guessed.
- `diagramSVG` auto-scales coordinates to a 360×258 viewBox; coordinates are arbitrary units. `diagramLayout` widens the margin
  on an axis when an edge box would be cut off (170 of 702 scenes were), so scenes that already fit are unchanged.
  A scene with only `panel` entities renders no SVG (just the panel cards).

**App state (storage.js / state.js / app.js)**

- `S = {done:{lessonId:true}, last, xp, hearts, streak, lastDay, quiz:{qk:{picked,ok}},
  exams:{unitId:{passed,correct,total}}}`, loaded from `localStorage` key
  `"boxes-and-arrows-v3"`; theme from `"boxes-and-arrows-theme"`. `storage.js` owns load /
  versioned validation / backup-before-save / export / import / `save()`. `exams` is separate
  from `done` so completion maths is unaffected.
- `view` is `"home"`, `"lesson"`, `"result"`, `"reviewdone"`, `"find"`, `"studio"`, `"canvas"`, `"napkin"` or `"saved"`; `current = {unit, lesson, step}`.
  Each view rebuilds `app.innerHTML` from HTML strings in `render/*`; `rerender()` re-runs the
  current view (used by the theme toggle).
- UI is event-driven by delegation: one click listener on `#app` reads `data-act`
  (`open`, `home`, `next`, `prev`, `theme`, `dismiss`, `continue`, `review`, `exam`, `answer`, `predict`, `reveal`).
  Keyboard (`interactions.js`): ←/→ step (held-key repeats ignored), 1–4 answer an
  unanswered quiz step, Esc leaves to home from every non-home view, Shift+E / Shift+I
  export / import progress.
- Finishing the last step marks `S.done[lesson]=true` and shows a pass/fail result card.

**Section exams and gating**

- Unit 01 is open; unit N unlocks when unit N−1's exam is passed (`unitUnlocked`). Migration
  runs once at load: a unit fully present in `S.done` with no `S.exams` record gets
  `{passed:true,migrated:true}` written back, and so does any unit with no record that sits **before** a unit the
  learner has already passed or started (R7 reordering), so existing progress is never locked out — and a
  recorded attempt (pass *or* fail) is never overridden. `unitExamPassed` reads only `S.exams`.
- `examPool(ui)` builds the exam from that unit's `QUIZ_BANK` entries, namespaced as
  `__exam__<unitId>::<lessonId>#<i>` — the lesson id is essential, because the per-lesson
  index restarts at 0 and would otherwise collide across a unit's lessons. Questions already
  answered correctly inline are dropped, but the pool never falls below 2 — thin banks
  (e.g. Shipping's 2) still demand a real pass. `startExam` clears that unit's previous exam
  answers so a retake is a fresh attempt; export/import must preserve the qk namespacing.
  **Held-out (R6):** a bank entry built with `H(...)` carries `held:true`. Inline injection skips it, so it is only seen in
  exams (and in Review once it has an `S.srs` entry). A unit with at least `EXAM_MIN` (8) held questions is examined on
  those alone; fewer are topped up from inline questions. Append held questions like any other so keys never move.
- Pass is `correct*10 >= total*7` (integer compare, no floats). Exams award XP but never deduct
  hearts — they are the unlock path.
- `nextLesson()` and `startLesson` both enforce the lock, so Continue cannot walk into a locked
  unit. The home hero falls back to a "take the section exam" CTA when the next unit is locked.

**Result card and mascot**

- `render/result.js::renderResult()` serves lessons, exams and review with the same 70% threshold;
  exams may pass their own `passed`. Pass = confetti canvas painted from `app.js` (CSP-safe, no
  library) plus Nodo's hop; fail = Nodo's slump plus a "review these" list of missed questions.
- Nodo (R14) is `mascotSVG(state)` in `render/mascot.js`: one inline-SVG drawing
  (pale central node with the face inside, dashed orbit ring, four gold/teal/blue satellite
  nodes joined by arrowed edges, no arms or legs: Nodo floats) with `idle` / `good` /
  `bad` / `think` faces; each spoke (edge + arrowhead + satellite) pulsates in length
  from Nodo's centre, staggered per satellite, so the sub-nodes breathe in and out
  (faster when good, barely when bad), and the whole orbit gently rotates around the
  upright face (livelier when good, drooped and near-still when bad, swaying around its
  tilt when thinking); satellites also spread and sparkle when good and droop and dim when bad. Injected into `#mascot-inner` for quiz reactions and reused via
  `inlineMascot(state, cls)` in the home hero (idle), Design Studio entry and brief (think) and
  the search empty state (think); `favicon.svg` is a simplified Nodo mark. Decorative
  (`aria-hidden`), token-coloured, no external assets. Fail is always shown; success is rolled at
  `MASCOT_SUCCESS_CHANCE` (0.45) and forced on a lesson's last *quiz* step. Every state is a static
  pose first (slump, hop end-state, think tilt), so `prefers-reduced-motion` still reads correctly.

**UI behaviour (styles.css / modules)**

- **Sticky chrome.** `.top` and `.lhead` are both sticky; `.lhead` stacks at `top:var(--top-h)`,
  measured from the real `.top` height by `measureTop()` (re-run on resize) so the stats bar is
  never covered. `.unithd` sticks per unit at `top:var(--top-h)` with `z-index:10` — above the
  rows, below the chrome (a third `z-index:20` would fall back to DOM order and paint over
  `.top`). The next unit's header replaces it.
- **Top bar on phones.** Below 720px the wordmark (`.brand > span:not(.mark)`) is dropped so the
  logo tile plus the four stats fit on one line; at ≤400px `.s-xp{display:none}`. `.brand` carries
  `role="img" aria-label="Boxes and Arrows"` so the bar stays labelled.
- **Resume scrolling.** `renderHome({resume:true,boot:true})` lands instantly on the resume row
  (or `nextLesson()` when `S.last` is stale/locked); `killSplash()` then pulses `.resume-here`
  for ~1.4 s to point it out. `history.scrollRestoration="manual"` is set before boot so the
  browser cannot undo the landing. `rerender()` passes `{keepScroll:true}` so the theme toggle /
  a dismissed notice never yanks the page. Reduced motion skips both the pulse and the scroll
  animation; focus is never moved. Do **not** add `scroll-margin` — it is inert under
  `block:"center"`. The unit-1 clamp does not occur because the hero gives ~550px of runway.
- **Loading splash.** `#splash` (in `app/layout.tsx`, outside `#app`) is a branded, CSS-animated
  overlay; `app.js` removes it from the DOM on handover (`revealApp()` / `killSplash()`), with
  `SPLASH_MIN=1200` / `SPLASH_CAP=2500` controlling the beat and `window` error/load fallbacks so
  a failed init cannot strand it. It is themed through the shared theme custom properties —
  there are no splash-specific dark rules. Keep the animation smooth and do **not** add
  "Loading…" copy — there is no work to report.

- **Phone feedback reveal.** After a quiz answer, `focusAfterRender` calls `revealFeedback()`
  (`render/chrome.js`), which scrolls `.q-fb` clear of the fixed `.lfoot` bar without sliding under `.lhead`.
  A `max-width:359px` block at the end of `styles.css` keeps the 320px layout from overflowing.

- **Diagram labels.** `placeLabels()` in `diagram.js` keeps a link label at its midpoint unless that hits a box,
  caption, other label or line; then it moves it along or beside the link, or wraps it to 2-3 lines. Link, sub and tag
  text carry a `var(--surface)` halo. `tests/diagram-labels.test.mjs` checks every scene.

**Rendering conventions**

- Templates are plain HTML strings built with `+` concatenation in `render/*`; icons via `ic(name)`
  referencing the SVG symbols in `app/sprite.ts`. Escape user-facing data with `esc()`.
- State mutations then re-render; no virtual DOM, no framework.

**Constraints to respect**

- Production CSP lives in `vercel.json`: `script-src 'self' 'unsafe-inline'` (Next's
  static-export hydration payloads, `self.__next_f.push(...)`, need inline execution — ADR-0001),
  `connect-src 'none'`, `base-uri 'none'`, `form-action 'none'`, `frame-ancestors 'none'`.
  `'unsafe-eval'` and HMR websockets are **dev-only** (`next.config.mjs`) and must never reach
  `vercel.json` or a production build. Do not author inline `<script>`s, `eval`, network
  calls or base-tag usage in served sources (`npm run csp:check` enforces it). External network
  is limited to the declared Google Fonts. No Proxy/middleware, nonce, Node runtime or dynamic
  rendering — the export must stay fully static.
- Accepted limitation: an explicit light/dark override that differs from the OS preference
  flashes the OS theme before hydration, because ADR-0001 forbids an authored inline boot
  script. This is accepted, not a defect.
- `localStorage` is the only persistence. Bumping the storage shape should migrate via the
  `Object.assign({done:{},step:{}}, o)` semantics used in `load()`, with a backup before save.
- Keep the classic course-file → `app.js` module script order in `app/layout.tsx` (mirrored in
  `index.html`); never reword course content as part of a structural change.
