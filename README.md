# Boxes & Arrows

A mobile-first, no-backend course for learning system design: **71 step-by-step lessons**
(905 steps) across **18 units**, drawn as boxes and arrows, with Duolingo-style
quick-check quizzes, section exams, XP, hearts, streaks, spaced **Review**, a
searchable glossary and a guided **Design Studio**.

Everything runs in the browser: no backend, no AI service and no server-side
progress. Progress is stored in `localStorage`. Next.js builds the app as a
**static export** (`out/`), and a regression suite guards DOM, focus, CSP and
pixel parity. Planned work lives in `docs/ROADMAP.md`; repo conventions for
agents live in `CLAUDE.md`.

## The course

Units unlock in order: pass a unit's section exam (70%) to open the next, or
use **Test out** on a locked unit to sit its exam directly and place past it.

| # | Unit | Lessons |
| --- | --- | --- |
| 01 | Foundations | 3 |
| 02 | Networking & the Edge | 4 |
| 03 | Scaling | 5 |
| 04 | Data & Storage | 5 |
| 05 | Distributed Data | 8 |
| 06 | Communication | 4 |
| 07 | Reliability | 7 |
| 08 | Architecture | 5 |
| 09 | Security | 3 |
| 10 | Shipping | 2 |
| 11 | Whole Systems | 4 |
| 12 | Design Judgement | 3 |
| 13 | Build the Giants: Messaging | 3 |
| 14 | Build the Giants: Media | 3 |
| 15 | Build the Giants: Social & Mail | 3 |
| 16 | Build the Giants: Mobility & Commerce | 3 |
| 17 | Build the Giants: Payments | 3 |
| 18 | Build the Giants: Search & Maps | 3 |

Each lesson is a step-by-step walkthrough: one idea per screen, a diagram that
builds up box by box, predict-before-reveal prompts on the "Case:" steps, and
one or two quick-check questions before the recap. Highlighted terms the
glossary knows are tappable and show their definition in place.

## Quizzes, exams and Review

- The question bank holds **348 questions**: 110 inline quick checks plus 238
  held-out questions that only appear in exams (and in Review once seen).
  Every question is tagged to a lesson goal, so a miss names what to revisit.
- **Section exams** draw from the held-out pool (at least 8 per unit), pass at
  70%, award XP and never deduct hearts: they are the unlock path.
- **Review** is spaced repetition with Leitner boxes (intervals 0/1/3/7/14/30
  days): misses return first, then the most overdue. The home screen shows how
  many are due. A brand-new learner's first round is drawn from unlocked units
  only. Correct review answers refill hearts.
- **XP**: +10 per correct answer. **Hearts**: start at 5, −1 per wrong answer,
  +1 per completed lesson and per correct review answer. At 0 hearts the app
  diverts to Review until you refill. **Streak**: one day counted per day with
  a completed lesson. Nodo, the mascot, reacts to answers: a living network graph with one big
  friendly node, smaller satellite nodes in a gently rotating orbit on edges that pulsate long and short, so the character teaches
  the course metaphor. Nodo also greets you in the home hero, thinks alongside the
  Design Studio, and shows up when a search finds nothing.

## Design Studio, search and glossary

- **Design Studio**: four briefs (URL shortener, news feed, chat, rate limiter),
  each unlocked by its reference lesson, plus a blank brief after the Whole
  Systems exam. Six guided stages (requirements, numbers, boxes, bottleneck,
  trade-offs, failure), committed before the reference design is revealed and
  checked deterministically: no server, no AI grading.
- **Free canvas**: an always-open practice diagram editor in the Design Studio
  section. Add boxes from a palette (client, load balancer, cache, queue, …),
  drag them around, connect arrows (sync or async), rename, duplicate and
  delete, keep notes and a self-check list, and start from prompt templates
  (blank, URL shortener, chat app, news feed, file storage). Up to 24 designs
  autosave in this browser and travel with Export progress. Copy a design as a
  text outline, or as a share link that carries the whole design in the URL;
  opening a share link shows an unsaved copy you can keep or discard. No score,
  no hearts, nothing to unlock.
- **Napkin math**: an always-open estimation calculator (`#/napkin`) beside the
  free canvas. Eight assumptions (users, writes, reads per write, record size,
  retention, replication, peak factor, hot-set share), four presets to argue
  with, and every result — QPS, storage, bandwidth, cache, servers — showing
  its working, including the 86,400-seconds-≈-10⁵ shortcut. Copy the summary
  or a share link; the last assumptions autosave and travel with Export
  progress. No score, nothing to unlock.
- **Search and glossary**: one view searches lessons and the 94-term glossary;
  every term points at the lesson that teaches it. Locked lessons are shown
  but cannot be opened until their unit unlocks.
- **Notes and bookmarks**: bookmark any lesson (even a locked one, from
  search — opening it still respects the lock) and keep a plain-text note on
  each lesson, autosaved as you type. The Saved page (`#/saved`) lists both
  together with a filter, notes are searchable from search ("Your notes"),
  and everything travels with Export progress. No score, nothing to unlock.
- **Export / Import progress** buttons on the home screen (Shift+E / Shift+I
  also work) move the `localStorage` save between browsers as JSON.

## Deep links

Every view has a shareable hash URL (hash routing, so static hosting
serves them all). In-app navigation updates the URL, Back/Forward move
between views, and a reload keeps your place. Lessons and glossary
terms have **Copy link** buttons.

| URL | Lands on |
| --- | --- |
| `#/` | Course map (resume scroll) |
| `#/lesson/dns` | That lesson, from step 1 |
| `#/unit/scaling` | Course map scrolled to the unit |
| `#/exam/foundations` | That unit's section exam |
| `#/glossary/load-balancer` | Glossary, scrolled to the term |
| `#/search/sharding` | Search with that query (`#/search?q=sharding` also works) |
| `#/studio` | Course map scrolled to the Design Studio |
| `#/studio/url-shortener` | That studio brief |
| `#/studio/canvas` | Free practice canvas (always open) |
| `#/studio/canvas/<data>` | A shared canvas design, as an unsaved copy |
| `#/napkin` | Napkin-math calculator (always open) |
| `#/napkin/<data>` | Calculator with shared assumptions |
| `#/saved` | Bookmarks and lesson notes (always open) |
| `#/review` | A spaced-review round |

Links cannot bypass progression: a locked lesson, unit, exam or brief
lands on the course map with a notice naming what unlocks it. Unknown
links land on the course map.

## Files

The legacy static tree is the source of truth for course data and rendered
markup. `app/` is the Next shell that serves it; `public/` holds byte-identical
static copies of the root assets.

- `app/layout.tsx`, `app/page.tsx` — Next shell: meta, splash, SVG sprite and
  the classic scripts in fixed order via `next/script beforeInteractive`.
- `app/AppBoot.tsx`, `app/AppModule.tsx` — client-only bootstrap; `app.js` is
  injected after hydration, never bundled and never server-rendered.
- `app/sprite.ts` — single source of truth for the ~30 `<symbol id="i-*">`
  definitions.
- `index.html` — original static shell, kept as the parity/DOM fixture source.
- `styles.css` — all styling (mobile-first, light/dark). Unit accents are
  `--u1` … `--u18`.
- `course.js` — core course data as plain globals: `COURSE_UNITS` (the 11 core
  units, in teaching order, including lesson membership for lessons whose text
  lives in `course-enhance.js`) and `COURSE_LESSONS` (40 lessons).
- `course-judgement.js` — unit 12, **Design Judgement** (3 lessons).
- `course-enhance.js` — lesson data for Networking & the Edge plus the
  Reliability, Architecture and Data & Storage additions (10 lessons).
- `course-unit13.js` … `course-unit18.js` — the six **Build the Giants** units
  (3 lessons each).
- `course-studio.js` — Design Studio briefs (`STUDIO_BRIEFS`, `STUDIO_BLANK`).
- `course-quizzes.js` — the quiz bank (`QUIZ_BANK`, 348 questions), the inline
  quick checks, and `PREDICT_BANK` for predict-before-reveal.
- `glossary.js` — glossary data plus pure search and term-lookup functions.
- `router.js` — pure hash-route parse/build/resolve for deep links (R15);
  `app.js` owns history, titles and rendering.
- `app.js` — module bootstrap/orchestration entry only (`type="module"`),
  injected after hydration.
- `state.js`, `storage.js` — shared app state, gating, review pool; versioned
  `localStorage` validation, backup, export/import, theme.
- `srs.js` — pure Leitner spaced-review boxes.
- `quiz.js`, `interactions.js` — quiz/review/exam logic; delegated events and
  keyboard shortcuts.
- `diagram.js` — SVG diagram geometry and rendering.
- `studio.js`, `studio-run.js` — pure studio scoring; studio actions.
- `canvas.js`, `canvas-run.js` — pure free-canvas logic (palette, templates,
  share encoding, outline); canvas actions and autosave.
- `napkin.js`, `napkin-run.js` — pure napkin-math estimation (presets,
  workings, share encoding); calculator actions and autosave.
- `saved.js`, `saved-run.js` — pure notes/bookmarks logic (toggle, note
  set/clear, search, filter, cleaning); saved actions and autosave.
- `util.js` — shared helpers (`esc`, `boldMd`, choice shuffling).
- `render/chrome.js`, `render/home.js`, `render/lesson.js`, `render/find.js`,
  `render/studio.js`, `render/canvas.js`, `render/napkin.js`,
  `render/saved.js`,
  `render/quiz-view.js`, `render/result.js`,
  `render/mascot.js` — HTML-string view builders.
- `vercel.json` — pins the Vercel build (`npm ci`, `npm run build`, output
  directory `out`, no framework preset) plus the production CSP.
- `next.config.mjs` — `output: 'export'`; CSP relaxation is dev-only.
- `docs/ROADMAP.md` — the improvement tracker. `docs/` also holds the Next.js
  migration plan, ADR-0001 (static export/CSP) and phase reports.
- `tests/` — unit tests (`*.test.mjs`) plus smoke, phone-layout, parity, CSP
  and pixel-baseline harnesses; `tests/PIXELS.md` is the baseline protocol.

The course files all push onto the same `COURSE_UNITS` / `COURSE_LESSONS`
globals and load **before** `app.js`, so the app renders every unit with no
per-unit code. Script order (mirrored in `app/layout.tsx` and `index.html`):

`course.js` → `course-judgement.js` → `course-enhance.js` →
`course-unit13.js` → `course-unit14.js` → `course-unit15.js` →
`course-unit16.js` → `course-unit17.js` → `course-unit18.js` →
`course-studio.js` → `course-quizzes.js` → `app.js` (module, after hydration).

## Run locally

```sh
npm ci                 # install (Vercel runs this too)
npm run dev            # Next dev server (HMR; dev-only CSP relaxation)
npm run build          # static export into out/
npm run start          # python3 http.server on :3000 serving out/
```

Opening `index.html` via `file://` is not supported; serve over HTTP. Deploy
the exported `out/` as a static site. On Vercel, `vercel.json` sets the
install/build commands and `outputDirectory: "out"` explicitly. Vercel also
blocks commits whose git author email is not linked to a GitHub account with
access to the project. No server, runtime or backend is needed.

Checks (full suite):

```sh
npm run build                          # static export, 3/3 prerendered pages
npm run typecheck                      # tsc --noEmit
npm test                               # unit tests
npm run smoke                          # rendered-HTML fixtures against out/
npm run phone                          # phone layout gate, 320/360/390/430px
node tests/pixel-baseline.mjs compare  # 40-case pixel gate against out/
npm run csp:check                      # no authored inline <script> in served sources
npm run csp:headers                    # prod/dev CSP plus live dev headers
node tests/next-parity.mjs             # DOM/focus/sprite parity on out/
node tests/next-parity-report.mjs      # shell, script-order and parity assertions
```

The smoke / pixel / phone harnesses need a server already serving `out/` at
`APP_URL` (default `http://127.0.0.1:8771/`); the parity harnesses default to
`http://127.0.0.1:8768/`. Do not use the retired `:8765` host. The pixel
baseline is versioned in `tests/pixels/manifest.json`; see `tests/PIXELS.md`
for the capture protocol (re-baselining needs the Mac Chrome, roadmap R12).

## Content source

- Core units: lesson text and diagram scenes extracted from the deployed
  [designed-to-scale](https://designed-to-scale.vercel.app/) bundle. If the
  upstream course changes, re-run the extraction rather than hand-editing
  `course.js`.
- Design Judgement: written for the daily learning-drip series (guarantees,
  consistency, scaling).
- Networking & the Edge and the Reliability/Architecture/Data additions:
  grounded in
  [karanpratapsingh/system-design](https://github.com/karanpratapsingh/system-design),
  [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer)
  and [ByteByteGoHq/system-design-101](https://github.com/ByteByteGoHq/system-design-101).
- Build the Giants (units 13–18): written from the ByteByteGo guides for
  messaging, media, social and mail, mobility and commerce, payments, and
  search and maps. Guide URLs are credited in each lesson body.

## Conventions

- Root files are the source; `public/` copies must stay byte-identical. After
  editing a root asset, sync it to `public/` and rebuild.
- Entry assets (styles.css, app.js, favicon.svg) and every classic course script
  carry a `?v=` version (`ASSET_VERSION`), bumped whenever any of them change;
  other CSS/JS revalidates via `vercel.json` headers.
- Adding a unit: push a unit object onto `COURSE_UNITS`, add its lessons to
  `COURSE_LESSONS`, add any new course file to the script order above (root
  and `public/`, `app/layout.tsx` and `index.html`), and define its `--uN`
  accent in `styles.css` (light and both dark blocks).
- Production CSP lives in `vercel.json`: `script-src 'self' 'unsafe-inline'`
  (Next's static-export hydration payloads need inline execution);
  `connect-src`, `base-uri`, `form-action` and `frame-ancestors` remain
  `'none'`. No authored inline `<script>` in served sources; `npm run
  csp:check` enforces this. `'unsafe-eval'` and HMR websockets are dev-only
  in `next.config.mjs` and must never reach production.
- Persistence is `localStorage` only, under `boxes-and-arrows-v3` (progress,
  XP, hearts, streak, quiz answers, review boxes, studio runs, canvas designs,
  napkin-math assumptions, bookmarks and lesson notes) and
  `boxes-and-arrows-theme` (colour theme, defaults to `auto`). **Accepted
  limitation:** an explicit light/dark override that differs from the OS
  preference flashes the OS theme before hydration; ADR-0001 forbids an
  authored inline boot script, so there is no pre-paint fix.
