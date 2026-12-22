# Roadmap and tracker

The plan comes from the learner-and-teacher review of the app (12/2026). The review doc is
<https://claude.ai/artifact/HuSPKQc8eVqp9nKRDZBBJd>. This file is the **single source of truth** for what
is planned, in progress and done. It is worked over many chat sessions, so keep it accurate.

## How a session uses this file

1. Read this file first, then `CLAUDE.md`. Pick the **In progress** item, or the first **Todo** item whose
   dependencies are Done. Work **one item at a time**.
2. Set the item to **In progress** and commit that change with the first piece of work.
3. Finish it only when its acceptance criteria hold and the regression gates in `CLAUDE.md` pass.
4. Before ending the session: set the status, add one line to the session log, and commit and push.
   If an item is left half done, leave it In progress and write what remains in its Notes.

Statuses: **Todo**, **In progress**, **Done**, **Blocked** (say why in Notes).
Effort is a rough guess: S is a few hours, M a few days, L a week or more of content writing.

## Tracker

| ID | When | Item | Status | Effort | Depends on |
| --- | --- | --- | --- | --- | --- |
| R1 | Now | Shuffle quiz choices with a stable per-question order | Done | S | none |
| R1b | Now | Even out option lengths so the correct answer is not the longest (content pass) | Done | M | none |
| R2 | Now | Show the reason for the option the learner picked, not only the correct one | Done | S | none |
| R3 | Now | Make review truly spaced (box per question, due count on home, misses return first) | Done | M | none |
| R4 | Next | Predict-before-reveal on the 83 "Case:" steps | Done (81 of 83; 2 deferred to R12) | M | none |
| R5 | Next | Four or more varied questions per lesson, each tagged to a goal | Done | L | R1 |
| R6 | Next | Exams from a held-out pool never shown inline, at least 8 questions per unit | Done | M | R5 |
| R7 | Next | Move units 11 and 12 to where their topics belong; split Data & Storage | Done | S-M | none |
| R8 | Next | Design studio: blank brief, guided steps, self-check against a reference design | Done | L | R5 |
| R9 | Later | Glossary, search, placement check, visible export and import | Done | M | none |
| R10 | Later | Teacher kit: instructor notes, discussion prompts, printable recaps, progress report page | Dropped | M | R9 |
| R11 | Later | Bring units 13-18 into the house style | In progress | M | none |
| R1c | Now | Phone layout audit (320-430px): no sideways scroll, footer buttons on one line, answer feedback visible | Done | S | none |
| R12 | Now | Re-baseline the 10 quiz pixel images on the Mac (manifest v3) after R1 and R2 | Blocked | S | R1, R2 |
| R13 | Now | Small fixes: fresh-learner review scope, glossary term popovers, panel bold, root imports, README refresh | In progress | S | none |
| R14 | Now | New mascot: Nodo across dock, result, hero, studio, search and favicon | In progress | S | none |
| R15 | Now | Deep links: hash routes for lessons, units, exams, glossary, search, studio, review | In progress | S | none |
| R16 | Now | Search coverage: index lesson body, callouts and changes, not just titles/summaries | In progress | S | none |
| R17 | Now | UPI lesson factual pass: roles, PIN, settlement, reversal, dated stats | In progress | S | none |
| R18 | Now | Free practice canvas: drag boxes, arrows, templates, saved designs, share links | In progress | M | R8, R15 |
| R19 | Now | Napkin-math calculator: estimation with workings, presets, share links | In progress | S | R15, R18 |
| R20 | Now | Notes and bookmarks: per-lesson notes, saved page, notes in search | In progress | S | R15, R16 |

## Item details and acceptance criteria

**R1 Shuffle quiz choices.** Today 85 of 90 correct answers sit in slots 1 or 2 and choices are never shuffled.
- Display order is a deterministic shuffle seeded from the question text, so a question looks the same in a
  lesson, an exam and review.
- Saved progress still stores the **original** option index (`S.quiz[qk].picked`), so existing progress and
  export/import keep working.
- Keys 1-4 and the visible numbers follow the displayed order.
- A test proves the order is stable, is a permutation, and that correct answers spread across all four slots.

Done 2026-12-03: `choiceOrder()` in `util.js`, used by `render/quiz-view.js` and the number keys in
`interactions.js`. The seed salt `#78` was chosen so the shipped bank spreads 23/22/22/23 across slots A-D.
Tests in `tests/quiz-order.test.mjs`. Adding questions later keeps the same salt; re-check the spread then.

**R1b Option length bias.** The correct option is the longest in 56 of 90 questions (chance is about 25%).
This edits course content, so do it as its own commit, wording only, and keep every meaning. Done when the
correct option is the longest in no more than about 35% of questions.

Done 2026-12-04: 79 option texts reworded (wording only, same meaning, `why` lines untouched; mostly lengthened
distractors, a few correct options trimmed). Correct is now the unique longest in 26 of 90 (29%, was 56). Guarded
by a test in `tests/quiz-order.test.mjs`. Question text is unchanged, so display order and saved progress hold.

**R2 Reason for the picked option.** Every wrong option has its own `why`, but the app shows only the correct
one. On a wrong answer show why the picked option is wrong, then why the right one is right. Done when a test
shows both reasons render and a correct answer is unchanged.

Done 2026-12-03: a wrong answer now shows "Your pick:" with that option's reason, then "The answer:".
Covered by `tests/quiz-order.test.mjs`.

**R1c Phone layout.** Done 2026-12-03: at 320px the home scrolled sideways by 12px and the lesson footer
buttons wrapped; after a wrong answer the feedback sat under the fixed action bar. Fixed with a
`max-width:359px` block in `styles.css` and `revealFeedback()` in `render/chrome.js`. Gate: `npm run phone`
(`tests/phone-layout.mjs`, 320/360/390/430 wide, needs a server on :8771 and `CHROME_PATH`). Left for later:
the sticky chrome takes about 214px of a 740px screen.

**R12 Pixel re-baseline.** R1 and R2 intentionally change five pixel cases (two widths each, 10 images). The diagram label fix (2026-12-04) also changes every pixel case that shows a diagram, and R4 changes Case steps; review those by eye too. Quiz cases:
`04-quiz-unanswered`, `05-quiz-correct`, `05-quiz-wrong`, `10-exam-question`, `11-review-question`. The
baselines come from the Mac Chrome described in `tests/PIXELS.md`, which this cloud environment cannot
reproduce, so `node tests/pixel-baseline.mjs compare` will fail on those 10 until someone re-baselines.
On the Mac: `npm run build`, serve `out/` on :8771, then
`INTENTIONAL_REBASELINE=1 node tests/pixel-baseline.mjs capture` with a new manifest version and label
(for example v3, `next-v2`), as `tests/PIXELS.md` requires. Review the five cases by eye first.

**R3 Real spaced review.** Replace the random draw (`startReview`) with per-question boxes in `S`, a due count
on the home screen, and missed questions returning first. Needs a storage migration with backup, per the
constraints in `CLAUDE.md`. Otherwise rename the mode so it does not claim "spaced".

Done 2026-12-03: `srs.js` (pure Leitner boxes 0-5, intervals 0/1/3/7/14/30 days) keyed by `lessonId#i`;
`S.srs` is additive (STATE_VERSION stays 3), seeded once from existing answers when a save has none (backup is
written at load as before). Inline, exam and review answers all record. Review picks misses, then most overdue,
then unseen; with nothing due it offers the soonest-due and says so. Home shows an "N due" chip. Tests:
`tests/srs.test.mjs`; the phone gate checks the chip, the Review button and miss-first order at 320-430px.
Not yet: a visible per-box breakdown, and exams do not draw from `S.srs`.

**R4 Predict before reveal.** On "Case:" steps, ask "what breaks next?" with a few options before the diagram
changes. Reuses the existing scenes. Needs a small step type and a test fixture.

Engine done 2026-12-04, content 15 of 83: `PREDICT_BANK` in `course-quizzes.js`, `predict`/`reveal` actions,
`tests/predict.test.mjs`, phone gate coverage. Done lessons: vertical-horizontal, load-balancing, stateless, caching,
cdn, sql-nosql, indexes, storage-engines, replication, sharding. Content finished 2026-12-07: 81 of 83 Case steps (added with `PB(id,{...})` blocks after `PREDICT_BANK` in `course-quizzes.js`; the right answer is the longest option in 22 of 81).
Deliberately skipped: `request-lifecycle`, whose Case step is a pixel baseline; do it together with R12.
Rules for new prompts: one right answer, a `why` on every option, the right answer not always the longest, and the
setup restated in `q` because the body is hidden until the learner commits or taps "Just show me".

**R5 More and varied questions.** Target at least 300 questions: numeric estimate, ordering, read the diagram,
tradeoff, failure diagnosis. Each tagged to a lesson goal so a miss names the goal.

Done 2026-12-05 (engine 2026-12-04). Final state: 348 questions (110 inline, 238 held-out for exams and Review), every one tagged with a lesson goal, every lesson has at least four. The inline checks stay few because "Next" is blocked until each is answered; the extra variety lives in the held-out pool (R6). Earlier note: typed questions (`X()` in `course-quizzes.js`), goal
tags and "Goal to revisit" on a miss, the kind chip, diagram questions, tests in `tests/predict.test.mjs`. The bank is
110 questions (90 original, 20 typed). Lessons with 4 new typed questions: caching, load-balancing, indexes,
replication, sharding. Remaining: the other 66 lessons, about 3 each, then tag the 90 original questions with a goal
and kind. Authoring rules: append with `push()`, exactly one right answer, a `why` on every option, the right answer
not always the longest (`tests/quiz-order.test.mjs`), and the spread across slots A-D stays even. Note that inline
checks block "Next" until answered, so five checks in a row per lesson is the ceiling; consider moving extras to
Review only when R6 adds held-out questions.

**R6 Held-out exams.** Today exams re-ask lesson questions and Shipping has two. Draw exams from questions never
shown inline, at least 8 per unit.

Engine done 2026-12-04, content complete 2026-12-04/05: 215 held-out questions, 9 to 17 in each of the 18 units (`tests/held-exam.test.mjs` enforces at least 8 per unit). Started while R5 is still In
progress (a deliberate deviation from the dependency rule: the engine does not need R5's content). `H()` in
`course-quizzes.js` marks a question `held`; held questions are skipped by inline injection, drive `examPool` alone when a
unit has at least `EXAM_MIN` (8), otherwise top up from inline questions, and join Review once seen. Tests in `tests/held-exam.test.mjs`.

**R7 Unit order.** Idempotency (unit 12) is used in 8 earlier lessons, DNS (unit 11) in 5, API gateway in 4.
Move these topics earlier and split Data & Storage (11 lessons, about 15% of the course). Migrate saved progress
and exam records so nobody is locked out.

Done 2026-12-05. New order: Foundations, Networking & the Edge (TCP/UDP, DNS, proxies, API gateway), Scaling, Data & Storage
(SQL/NoSQL, normalization, indexes, storage engines, geohashing), Distributed Data (replication to files, 8 lessons), Communication,
Reliability (+ idempotency, circuit breakers, backpressure), Architecture (+ event sourcing), Security, Shipping, Whole Systems,
Judgement, then the Giants. Still 18 units / 71 lessons; unit ids `networking` and `distributed-data` are new, `patterns` is gone.
`backfillExams` now also passes any record-less unit that sits before progress the learner already made. Five "Next up" callouts
were rewritten at the seams. Unit colours follow position, so most units changed accent (pixel baselines need R12).

**R8 Design studio (plan, 2026-12-06).** Source: the review says "Unit 9 shows three designs; the learner never designs one."
Goal: the learner designs a system from a one-line brief through six guided stages, then checks the result against a reference
design. No server and no AI grading: every check is deterministic and the learner marks their own free text against a rubric.

*Stages (the same six for every brief).*
1. **Requirements**: pick the promises that matter from the six in Guarantees Before Components and rank the top three.
2. **Numbers**: type estimates (requests per second, storage, bandwidth); a number counts as a hit within a factor of 3 of the
   reference, and the working is shown after the commit (Napkin Math method).
3. **Boxes**: tap components from a palette onto a canvas and tap two to link them (no drag, so it works on a 320px phone). Drawn
   with the existing `diagramSVG`, so labels and clipping reuse R-labels work. Checked against the reference's required boxes and links.
4. **Bottleneck**: choose which box breaks first at the numbers from stage 2.
5. **Tradeoffs**: choose the one promise to weaken on purpose and the technique that pays for it.
6. **Failure**: pick a box to lose and what the system should do; compare with the reference's failure plan.
Each stage commits first, then reveals the reference (the predict-before-reveal pattern from R4), then asks "did you cover it?".

*Data and files.* New classic script `course-studio.js` exposing `STUDIO_BRIEFS` (loaded before `course-quizzes.js`, so mirror it in
`app/layout.tsx` `CLASSIC_SCRIPTS`, `index.html`, `public/`). Each brief: `{id, title, brief, after: lessonId, stages:[...], reference:{scene, notes}}`.
Reference scenes are copied from the matching lesson in unit 11 or the Giants units so they stay consistent. New module
`studio.js` (pure scoring, no DOM) and `render/studio.js` (HTML strings), a `studio` view with `data-act`s `studio-open`,
`studio-pick`, `studio-commit`, `studio-self`; Esc leaves, digits pick like a quiz.

*State.* Additive field `S.studio = {briefId: {stage, answers, selfCheck, done}}`, like `srs`: STATE_VERSION stays 3, `cleanStudio` in
`storage.js` validates, export and import carry it, free text stays in `localStorage` only. Completion gives XP once per brief.

*Gating.* A brief opens when its reference lesson is done. A "blank brief" (the learner writes their own one-liner and gets the
same six prompts with a generic rubric) opens after the Whole Systems exam is passed.

*Slices, each shippable alone.*
- **R8a (Done 2026-12-06)** engine, view, storage field, tests and ONE brief (URL shortener, reference from its lesson), home entry card, phone gate case.
- **R8b (Done 2026-12-06)** three more briefs (news feed, chat, plus rate limiter) with rubric data and the option-length and answer-position guards.
- **R8c (Done 2026-12-06)** blank brief, export/import check, home "Studio" row, docs and smoke fixture.

*Tests.* Pure scoring tests (factor-of-3 rule, box and link matching, stage order); brief data validation (all six stages, references
resolve, accepted answers non-empty, correct options not usually longest); storage migration (a save without `studio` loads);
`npm run phone` extended to open the studio at 320 to 430px; `smoke` gets a `studio` fixture. Pixel baselines wait for R12.

*Open decisions for the owner.* (1) Gate by lesson, or leave the studio open from the start? Plan: lesson-gated. (2) How many briefs
in v1? Plan: four. (3) Should free-text answers be exportable? Owner: no, the course is self-guided. v1 has no free text except the blank brief's one-liner, kept out of the export. (Original plan: yes, in the existing progress file, so a teacher (R10) can read them.

**R11 House style for units 13-18.** The "Build the Giants" units were written as book reports on their
ByteByteGo guides; units 1-12 teach directly. House style derived from units 1-12 (measured): concrete
second-person problem hook, problem -> solution/technique -> tradeoff -> Case step with predict-before-reveal
-> quick checks -> recap with `<ul class="takeaways">` and a "Next up:" callout naming the following lesson;
summaries <=24 words; ~49 words/step; ~4 glossary term spans per lesson; correct quiz option uniquely longest
in ~27% of questions. R11 applied it to all 18 lessons: summaries cut to <=24 words, openings rewritten as
hooks, guide meta-voice removed from prose (source credit once per lesson; units 16-18 repeated it nearly
every step), one existing failure step per lesson converted to a Case step with a predict prompt (18 new,
99 of 101 Case steps now covered), recaps converted to takeaways, splintered compare-table headers in
units 13-14 fixed, term spans added (70 total, all resolving), fix steps relabelled `solution`, quiz
option lengths rebalanced (correct uniquely longest 44% -> 29%), and wrong Next-up targets fixed
(Reddit pointed at payments, search/maps at "the unit review"). Ids, titles, goals, scenes, step counts
and correct answers unchanged. Guarded by `tests/r11.test.mjs`. In progress until browser gates run.

**R13 Small fixes.** Five leftovers from a fresh read of the live app against latest main.
- Fresh-learner Review: `reviewItems()` fell back to every lesson when nothing was finished or boxed, so a new
  learner could be served advanced questions. The fallback now draws only from unlocked units; done/boxed pools,
  held-out boxed questions, the due chip and hearts refill are unchanged. Pool logic extracted as pure
  `reviewPool()` in `state.js` and tested in `tests/r13.test.mjs`.
- Glossary term popovers: inline `<span class="term">` was inert. Terms `lookupTerm()` in `glossary.js` can
  resolve (case, plurals, parentheticals, a small alias table; unknown terms stay plain spans) render as buttons
  that open a definition card with a close button, Esc and outside-click dismissal, and a link to the teaching
  lesson only when its unit is unlocked (otherwise the lesson title as text).
- Panel lines author `**bold**` (Napkin Math) but rendered it raw. `boldMd()` in `util.js` escapes first, then
  transforms; course wording untouched.
- `interactions.js` and `quiz.js` imported `"../state.js"` / `"../quiz.js"` from the repo root; now `"./"`.
- README refreshed: current unit order, file list (glossary, studio, srs, find), script order, Review/SRS,
  studio, search and test-out descriptions.
- Follow-up from live verification (2026-12-21, R13 live on Vercel): the glossary card could clip below the
  fold on a phone viewport. It is now a bottom sheet appended to `document.body` (no ancestor can clip it),
  fixed clear of the lesson footer and safe area, `max-height` in `dvh` with its own scroll; its buttons route
  through the sheet itself since it lives outside `#app`. Napkin Math panel bold is now weight 800, and a
  leading `# ` panel line renders as a styled question (`.panel-q`, escape-first via `panelLine()` in
  `util.js`) instead of showing the literal marker.

**R14 Nodo.** The old blue box said nothing about the course, and the first replacement
concepts still read as a rounded rectangle with legs. The owner picked Nodo from four
silhouette-first concepts on 2026-12-21: a living network graph, one big pale central node
with the face inside and a dashed orbit ring, four gold/teal/blue satellite nodes joined by
thick arrowed edges, no arms or legs (Nodo floats over a soft shadow).
`mascotSVG(state)` in `render/mascot.js` draws one geometry with `idle` / `good` /
`bad` / `think` faces; each spoke (edge + arrowhead + satellite) pulsates in length from
Nodo's centre, staggered per satellite, so the sub-nodes breathe in and out (faster when
good, barely when bad, static mid-length under reduced motion), and the whole orbit
gently rotates around the upright face (livelier when good, drooped and near-still when
bad, swaying around its tilt when thinking); satellites also spread and sparkle when
good and droop and dim when bad; dock
reactions, success chance and timers are unchanged.
Placements: quiz dock (good/bad), result card
(pass/fail), home hero greeting (idle), Design Studio entry and brief (think), search empty state (think),
and a simplified Nodo `favicon.svg`. Token colours, CSP-safe inline SVG, decorative `aria-hidden`, static
poses under reduced motion. Live check found a returning browser pairing fresh JS with a
stale cached stylesheet (unversioned assets, no cache headers), rendering Nodo as an
oversized black silhouette; fixed by versioning the entry stylesheet/app.js/favicon
(`?v=r14-nodo`), adding `must-revalidate` Cache-Control for CSS/JS/favicon in
`vercel.json`, and giving Nodo's SVG presentation-attribute fallbacks plus intrinsic
width/height so stale CSS alone can never blacken or blow it up. Smoke fixtures for home/studio/result updated with the new markup; pixel
baselines still wait on R12. In progress until the browser gates run.

**R15 Deep links.** Hash routing so any static host serves shareable URLs: `#/` home,
`#/lesson/<id>`, `#/unit/<id>` (home scrolled to the unit), `#/exam/<unit-id>`,
`#/glossary/<term-slug>` (slug from the term, unique across the glossary), `#/search/<query>`
(`?q=` also accepted), `#/studio` (home scrolled to the studio section), `#/studio/<brief-id>`,
`#/review`. Pure parse/build/resolve in `router.js`; `app.js` owns history (push on in-app
navigation, replace while typing a search, `hashchange` for Back/Forward), document titles per
route, and cold-load boot from the hash. Locked lessons/units/exams/briefs never resolve to
content: they land on the course map scrolled to the unit (or studio section) with the notice
placed directly above that section (so it is in view, not stranded at the top of the page)
naming the lesson and the exam that unlocks it, keeping the original hash and a “(locked)” title; test-out stays an in-app action (its exam route
carries `history.state.place`, so a copied exam URL cannot place anyone). Unknown or malformed
hashes land at the top of home (notice in view) with the hash normalised to `#/`. Copy-link buttons in the lesson chip row,
the glossary bottom sheet and each glossary entry (clipboard API, URL toast fallback).
Entry assets bumped to `?v=r15-deep-links`. Tests in `tests/r15.test.mjs` (round-trips for
every lesson/unit/brief, locked decisions, unknown routes, slug uniqueness). In progress until
the browser gates run.

**R16 Search coverage.** `searchLessons()` indexed only title, summary, goals and step titles, so
a term taught only in step body text found nothing. The index now also covers step body (HTML
stripped, so tag names never match), callout text and changes lines, plus the shorter course-map
titles where they differ from lesson titles. Ranking: title matches first, then summary/goals/step
titles, then body-only matches; all query words must still match somewhere in the lesson. The
normalised index is cached per lessons object (WeakMap) so typing does not re-strip the course per
keystroke. Entry assets bumped to `?v=r16-search`. Tests in `tests/glossary.test.mjs`. A Typeahead
   glossary entry (90 terms, aliases autocomplete/type-ahead, taught in `how-search-engines-work`,
   which now names typeahead in its query-analysis step) closes the gap where the word occurred
   nowhere in the course. In progress
until the browser gates run.

**R17 UPI factual pass.** The UPI lesson (`upi-in-india`) conflated acquiring/issuing with the
actual roles and had NPCI debiting customer accounts. It now uses one coherent example (Alice:
PhonePe via ICICI payer PSP bank, HDFC remitter bank; Bob: bob@okaxis via Axis payee PSP bank,
SBI beneficiary bank), SIM-verified registration and account discovery, UPI PIN set and checked
by the account-holding bank, handle-based VPA resolution by the issuing PSP, debit/credit by the
two banks, collect/QR on the same rails, the ₹1 lakh standard cap with bank-set daily limits,
free person-to-person payments, UDIR/status-check failure handling with RBI T+1 auto-reversal
(₹100/day beyond), and deferred net interbank settlement through RBI accounts in daily cycles.
The undated "60% of digital retail" stat is replaced with dated NPCI figures (November 2026:
24.7 billion payments, ₹31.1 lakh crore). Glossary gains Virtual payment address, PSP bank,
Remitter bank and Beneficiary bank (94 terms). Entry assets bumped to `?v=r17-upi`. Tests in
`tests/r17.test.mjs`. In progress until the browser gates run.

**R18 Free practice canvas.** The studio briefs are staged and checked, and the blank brief is
done "on paper"; there was nowhere to just draw. The canvas is an always-open practice editor
(first row of the home Design Studio section, `#/studio/canvas`, never locked, no XP/hearts):
a 12-part palette in course vocabulary (glossary definitions where entries exist), tap to add,
pointer drag to move (DOM preview, commit on release), tap-tap or list-based connect with
sync/async arrows, rename/duplicate/delete, title + notes, prompt templates (blank, URL
shortener, chat app, news feed, file storage) that prefill starters without implying a graded
answer, and a tickable six-item self-check mirroring the studio stages. Boxes are focusable;
arrow keys nudge, Delete removes, Enter selects/connects, and every pointer action has a
button/list equivalent. Up to 24 designs autosave in additive `S.canvas` (40 boxes / 80 arrows
caps, cleaned on load, STATE_VERSION stays 3) and are included in progress export/import; the
last-opened design is restored. Copy outline (text) and copy share link
(`#/studio/canvas/<base64url JSON>`, size-guarded); a shared design opens as an unsaved draft
that only joins saved designs on "Save a copy", so a link never overwrites saved work, and a
malformed payload lands on the plain canvas with a notice. Pure logic in `canvas.js`, actions in
`canvas-run.js`, view in `render/canvas.js`; entry assets bumped to `?v=r18-canvas-fix` (polish follow-up). Tests in
`tests/r18.test.mjs`. In progress until the browser gates run.

**R19 Napkin-math calculator.** Estimation is taught in the lessons and demanded by every
studio brief, but the learner had nowhere to practise the arithmetic with feedback. R19 adds an
always-open calculator at `#/napkin` (home row in the Design Studio section, linked from the
canvas self-check): eight grouped inputs (daily active users, writes per user, reads per write,
record size, retention, replication, peak factor, hot-set share; sliders for the last three),
four presets labelled as assumptions to argue with (URL shortener, chat app, news feed, photo
sharing; any change marks the preset custom), and results that each show their working —
writes/reads per day, average and peak QPS with the 86,400 ≈ 10⁵ shortcut stated, storage per
day/year/total with retention × replication, bandwidth in/out average and peak, cache memory
for the hot set, and app servers at a stated ~5,000 QPS-per-server assumption. Human formatting
(K/M/B, KB–PB) plus magnitude guidance ("round to the nearest power of ten"). Copy summary
(assumptions + results + workings) and copy share link (`#/napkin/<base64url>`, size-guarded);
a shared link loads as a session override that never overwrites saved assumptions, and a
malformed payload lands on the saved assumptions with a notice. Last inputs autosave in additive
`S.napkin` (cleaned/clamped on load, STATE_VERSION stays 3) and travel with progress
export/import. Pure logic in `napkin.js`, actions in `napkin-run.js`, view in
`render/napkin.js`; typing repaints only the results so the caret stays put. Entry assets
bumped to `?v=r19-napkin`. Tests in `tests/r19.test.mjs`. In progress until the browser
gates run.

**R20 Notes and bookmarks.** Learners had nowhere to keep their own thinking against a
lesson. R20 adds a bookmark toggle in the lesson chip row and beside search results (a
bookmark is only a pointer, so a locked lesson can be saved for later; opening it still
respects locks and hearts), a per-lesson plain-text note in a `<details>` textarea on
the lesson view (autosaved on input, 2,000-character cap, edited label, escaped
wherever shown back, never interpreted as markup), and an always-open Saved page at
`#/saved` listing bookmarks and notes together, newest activity first, with a filter
(lesson, unit or note words), open/remove/clear actions (clearing a note asks first)
and a Nodo empty state. Home gains a Saved button with counts; lesson rows show
Bookmarked/Note markers; notes are searchable from `#/search` as a "Your notes"
section. Additive `S.saved = {bookmarks, notes}` (cleaned/clamped on load, entries for
lessons the course no longer has dropped, STATE_VERSION stays 3) travels with progress
export/import; old exports still import. Pure logic in `saved.js`, actions in
`saved-run.js`, view in `render/saved.js`; toggles repaint in place so the learner
never loses their place. Entry assets bumped to `?v=r20-saved`. Tests in
`tests/r20.test.mjs`. In progress until the browser gates run.

## Session log

| Date | Session work | Result |
| --- | --- | --- |
| 2026-12-03 | Review written, tracker created; R1 and R2 implemented | Done. 19 unit tests, build, typecheck, CSP, parity 40/40 and smoke (quiz fixture updated) pass here. Pixel gate needs R12 on the Mac |
| 2026-12-03 | Phone layout audit and fixes, `npm run phone` gate | Done. Gate fails without the fixes and passes with them. R3 is next, mobile-first |
| 2026-12-03 | R3 spaced review, mobile-first | Done. 26 unit tests, phone gate extended. Commit authored with the verified email |
| 2026-12-04 | R1b option-length pass | Done. Correct option longest in 29% of questions |
| 2026-12-04 | Diagram label overlap fix (reported from a phone screenshot); R4 engine and 15 predictions | Label hard collisions 541 -> 0 of 770. Gates pass; R12 now also covers diagram cases |
| 2026-12-06 | R8 design studio planned (stages, data, state, gating, slices R8a-R8c) | Planned, no code yet. Owner decisions listed at the end of the plan |
| 2026-12-05 | R7 unit reorder + Data split + exam migration | Done. Tests 56 (order, Next-up chain and migration tests) |
| 2026-12-05 | R5 finished: 90 originals tagged with goals and kinds, 23 more held-out questions so every lesson has 4+ | Done. Tests 50 |
| 2026-12-04 | R6 held-out exam engine + 215 questions across all 18 units | Done. Tests 49. Exam sizes changed, home fixture recaptured; pixel home rows need R12 |
| 2026-12-04 | R5 engine + 20 typed questions; diagram edge-clipping fix (170 scenes) | Tests 42. Quiz and diagram pixel cases need R12 |

## Notes

- Vercel blocks commits whose git author email is not linked to a GitHub account with access to the project.
  Commit with a verified email (see `CLAUDE.md`, Deployment).
- Smoke in this cloud environment reports `home` as failed only because Google Fonts is blocked
  (console error); its HTML still matches. Use `CHROME_PATH` to point the harnesses at Chromium here.
- Root files are the source and `public/` is a byte-identical copy. Sync, then `npm run build`, before pushing.
| 2026-12-06 | R8a design studio engine + URL shortener brief | `course-studio.js`, `studio.js`, `studio-run.js`, `render/studio.js`, `S.studio` (`cleanStudio`), home Design studio row (locked until the brief's lesson is done), `data-act="studio"` actions, 65 tests, phone gate walks all stages. Reference scene found by `sceneTitle` (quiz injection shifts step indexes). Next: R8b |
| 2026-12-06 | R8b news feed, chat and rate limiter briefs | Boxes stage now takes `crowd` and `entry` per brief; palette overlap and unique-lesson tests; 67 tests. Rate limiter has no finished-design step, so its reference is the "Many gateways, one budget" scene. Next: R8c |
| 2026-12-06 | R8c blank brief, export check, smoke fixture | `STUDIO_BLANK` (generic self-checks, gated on the Whole Systems exam), one-liner in its own localStorage key and never exported, home row, `studio` smoke fixture, phone gate walks the blank brief; 71 tests. R8 complete. Next: R4 remainder, R9 |
| 2026-12-07 | R4 content: 66 more predictions (81 of 83 Case steps) | `request-lifecycle` (2 Case steps) left for R12 because its Case step is a pixel baseline. 71 tests, phone gate pass. Next: R9 |
| 2026-12-07 | R9 glossary, search, test-out placement, visible export/import | `glossary.js` (89 terms), `render/find.js`, Search button and Export/Import buttons on home, "Test out" on locked sections (`placed` exam records; Continue skips placed units). 74 tests; phone gate walks find view. The phone gate now taps the resume row, because on a 320px phone the hero Continue button can sit under the sticky bar after the boot scroll. Next: R10 |
| 2026-12-08 | R10 dropped | Owner: the app is a self-learning tool, so there is no teacher support (no instructor notes, discussion prompts or report page). Printable recaps are not wanted either. Next: R11 |
| 2026-12-21 | Humanizer pass on course prose | Em dashes in prose cut from about 1,040 to 371 (the rest are label-style, left on purpose); a few AI-sounding lines hand-edited in unit 18 and event sourcing; UI strings in `render/*` and `quiz.js` no longer use dashes. No facts, titles, ids or Case keys changed. 74 tests, phone gate pass. |
| 2026-12-21 | R13 small fixes (branch `r13-small-fixes`, uncommitted for review) | Fresh-learner Review scoped to unlocked units, glossary term popovers, panel `**bold**`, root `./` imports, README refresh. 84 tests, build, typecheck and CSP check pass. Left In progress: smoke/phone/parity harnesses could not launch Chrome in that environment (launch policy error), so run them before marking Done; pixel gate still waits on R12. |
| 2026-12-21 | R13 live-verification follow-up (with R14 branch) | Glossary card is now a body-level bottom sheet (dvh max-height, scrollable, clear of footer/safe area); panel bold weight 800; leading `# ` panel lines render as styled questions. Tests in `tests/r14.test.mjs`. Browser gates still outstanding |
| 2026-12-21 | R14 Nodo mascot (branch `r14-mascot`, uncommitted for review) | Owner picked Nodo, the network-graph node, over the earlier mascot concepts; new mascot across dock, result, hero, studio, search empty state and favicon; stale mascot naming removed from served sources. Unit tests, build, typecheck and CSP check pass; smoke/phone/parity and pixel gates still outstanding (R12) |
| 2026-12-21 | R15 deep links (branch `r15-deep-links`, uncommitted for review) | Hash routes (`#/lesson/<id>`, `#/unit/<id>`, `#/exam/<unit-id>`, `#/glossary/<slug>`, `#/search/<q>`, `#/studio[/<brief>]`, `#/review`) via pure `router.js`; locked routes land on the map with a notice, unknown hashes normalise home; copy-link in lesson/glossary; titles per route. 102 tests, build, typecheck, CSP check pass; smoke/phone/parity gates still outstanding |
| 2026-12-21 | R15 polish: route notices in view | Live check found locked/unknown notices off-screen after the scroll landing; locked notice now renders directly above the highlighted unit/studio section and the scroll lands on it, unknown routes land at the top, locked landings keep their hash with a “(locked)” title. Tests added in `tests/r15.test.mjs` |
| 2026-12-21 | R11 house style units 13-18 (branch `r11-house-style`, uncommitted for review) | Summaries/hooks/meta-voice/recaps/term spans/chapter arc normalised to units 1-12 style; 18 Case steps with predict prompts; table-header bug fixed; quiz option lengths rebalanced; Next-up chain fixed. 110 tests, build, typecheck, CSP check pass; smoke/phone/parity gates still outstanding |
| 2026-12-21 | R11 cache-bust follow-up | Live check: returning browser served stale unversioned course-unit*.js (old summaries, search missing unit 18). All classic course scripts now carry ?v=ASSET_VERSION like entry assets; bump ASSET_VERSION on any content-script change |
| 2026-12-21 | R16 search coverage | Live check: body-only terms found nothing; searchLessons now indexes step body/callouts/changes (HTML stripped) and course-map titles, ranked title > head > body, index cached per lessons object. ASSET_VERSION bumped to r16-search  Typeahead glossary entry + lesson mention added (word occurred nowhere before) |
| 2026-12-21 | R17 UPI factual pass | Roles corrected to payer/payee PSP + remitter/beneficiary, NPCI routes while banks debit/credit, PIN checked by remitter bank, T+1 auto-reversal, deferred net settlement via RBI, dated Nov 2026 NPCI stats, consistent Alice/Bob example, 4 glossary terms (94). ASSET_VERSION bumped to r17-upi. Browser gates still outstanding |
| 2026-12-21 | R18 free practice canvas | Always-open canvas in the Design Studio section (`#/studio/canvas`): palette add, pointer drag, tap-tap/list connect (sync/async), rename/duplicate/delete, templates, notes + self-check, 24 autosaved designs in `S.canvas` (export/import included), copy outline + share link opening as an unsaved draft, keyboard equivalents for every pointer action. ASSET_VERSION bumped to r18-canvas. Browser gates still outstanding |
| 2026-12-21 | R18 canvas polish | Live check: added boxes spawned overlapping template boxes (count cascade), panel hint/name truncated, heading painted a focus ring after reload, connect panel below the fold. Spawn is now a deterministic first-free-grid scan (duplicate lands beside, never on, the original), panel/hint/design chips wrap, canvas heading suppresses the programmatic-focus ring (still announced, not a tab stop), connect mode scrolls the diagram into view clear of sticky bars. ASSET_VERSION bumped to r18-canvas-fix. Browser gates still outstanding |
| 2026-12-21 | R19 napkin-math calculator | Always-open estimation tool (`#/napkin`, home Design Studio row + canvas self-check link): 8 grouped inputs with sliders, 4 presets (change marks custom), every result shows its working (86,400 ≈ 10⁵ shortcut stated, ~5,000 QPS/server assumption labelled), copy summary + share link opening as a session override, last inputs autosaved in additive `S.napkin` (export/import included). ASSET_VERSION bumped to r19-napkin. Browser gates still outstanding |
| 2026-12-22 | R20 notes and bookmarks | Always-open Saved page (`#/saved`, home button with counts): bookmark toggle in lesson + beside search results (locked lessons bookmarkable, opening still gated), per-lesson autosaved plain-text note (2,000-char cap, escaped, edited label), filterable saved list with confirm-before-clear, notes searchable in `#/search`, row markers. Additive `S.saved` (export/import included, unknown lesson ids dropped). ASSET_VERSION bumped to r20-saved. Browser gates still outstanding |
| 2026-12-22 | R20 polish | Live check: search count disagreed with listed sections and Saved chip aria-label pluralised wrongly. Search now shows one count line covering notes + lessons + glossary terms actually listed (`searchResultLabel` in `glossary.js`); aria-label singular/plural matches visible chip. ASSET_VERSION bumped to r20-saved-fix. Browser gates still outstanding |
