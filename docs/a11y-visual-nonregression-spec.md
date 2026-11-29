# Accessibility + visual non-regression spec

**Scope:** design/a11y only. No changes to `app.js` or `styles.css` in this task — this is the
contract for whoever implements them. Every claim below was verified against the served app at
`http://127.0.0.1:8765/` and the course globals, not against the planning brief.

**Baseline timing:** measurements were taken from clean `HEAD` (`806caf9`) before the module split.
While this spec was being written, the working tree began changing (`storage.js`, `state.js`,
`file-notice.js`, `tests/smoke.mjs`, `app.js` as a module entry). Capture the pixel baseline from a
clean worktree at `806caf9`, never from the moving working tree; re-run the §0 counts after each
extraction step.

## 0. Verified baseline (do not re-derive, re-verify after the change)

| Fact | Measured value |
|---|---|
| Course shape | 18 units, 71 lessons, 885 steps; 90 quiz steps, 795 scene steps |
| Diagram data | 2,801 links across scenes; 775 links have a `label`; 471 distinct labels; max 12 links in one scene (`storage-engines#6`); max 20 entities in one scene (`napkin-math#6`) |
| Entity types | `block` 2178, `db` 780, `crowd` 327, `device` 314, `panel` 236, `zone` 143, `queue` 57, `ring` 9, `ghost` 6 |
| Link metadata | 2,045 links carry `pts`; styles in data: `off` 67, `dashed` 104, `beat` 26, `cut` 11. The current renderer ignores `pts` and `style` and draws straight centre-to-centre lines. |
| Dangling refs | 7 links reference a `from`/`to` key not present in their scene |
| SVG today | `<svg viewBox="0 0 360 258" role="img" aria-label="Boxes and arrows diagram">`; zero focusable descendants; no `<title>`, `<desc>` or relationship text |
| Focus today | `renderStep()`, `renderHome()`, `renderResult()` and `rerender()` replace `app.innerHTML`; measured live: focus goes `BUTTON[data-act=next]` → `BODY`, `BUTTON[data-act=theme]` → `BODY`, `BUTTON[data-act=answer]` → `BODY`, result transition → `BODY` |
| Keyboard today | `ArrowRight`/`ArrowLeft` = next/prev (lesson view only); digits `1`–`4` = answer only on an unanswered quiz step; `Escape` = home **only in lesson view** (no-op on result/home) |
| Decision steps | 0 in the data; `renderStep` branches only on `st.quiz` |
| Responsive | No horizontal overflow at 320/375/390/400/719/720/768/1024; SVG width tracks `.wrap` (288 px at 320, 608 px at ≥719) |
| Copy | `index.html` line 7 claimed "works offline once loaded" at baseline; there is no manifest or service worker. The changing working tree has already deleted the claim — finalise with the wording in §5. |

---

## 1. Diagrams: accessible text, focus, links

### 1.1 Structure

1. Change the SVG root from `role="img"` to `role="group"`. `role="img"` is a leaf role: assistive
   tech treats its descendants as presentational, so focusable node groups would not be announced.
2. Give the root an `aria-label` built from real data, e.g.
   `Diagram for step 2 of 12, "Find the address (DNS)": 2 parts, 1 connection.`
   Add `aria-describedby` pointing to one visually hidden text summary (see 1.4). Do **not** also
   add `<title>` — it duplicates the label in most screen readers.
3. Render order stays byte-identical (zones → links → entities). Only add attributes and
   non-painted nodes. No coordinate, stroke, font-size or box-size changes.

### 1.2 Per-entity accessible name

Build one `aria-label` per plot entity as `label + ", " + role phrase + optional details`. Reuse
`labelOf(e)` so array labels (e.g. `["Web","Server"]`) stay in reading order.

| `e.type` | Role phrase / details | Example from the data |
|---|---|---|
| `device` | `client device`; append `e.form` when set ("phone") | `you, client device` |
| `block` | `service`; append `e.sub` when set | `DNS, service, resolver` |
| `db` | `data store` | `database, data store` |
| `queue` | `queue`; append `e.n` waiting items when set | `queue, 6 waiting` |
| `crowd` | use `e.label` verbatim (it already carries the count); append `users group` only if the label says neither "users" nor "people" | `9,600 users` |
| `zone` | `grouping` (dashed boundary); use `e.label`. Its dashed `<rect>` is a tab stop like any other plotted entity | `WEB TIER · 10 SERVERS, grouping` |
| `panel` | Not in the SVG: panel entities are filtered out of the plot and already render as `.panelcard` HTML with `<h3>` + `<p>` — keep that native semantics, no SVG tab stop | `Where the time went` |
| `ghost` | `illustrative component, not a deployed part` (visually dashed) | `largest machine you can buy, illustrative component` |
| `ring` | `hash ring`; add `N node markers` from `e.nodes.length`, and `e.label` (skip the role phrase if the label already contains "hash ring") | `hash ring · 0 → 2³², 4 node markers` |

Append `e.tags[].text` (max 2, matching the visual cap) as `, note: <text>`. Use the ghost role
phrase **verbatim** — `illustrative component, not a deployed part`; the table's example shortens it
only for width. Its job is to stop a screen-reader user treating an illustrative node as deployed
infrastructure. Do **not** verbalise
`heat`, `cpu`, `dead`, `opacity` or link `style` (`off`/`dashed`/`beat`/`cut`): those are visual
encodings the current renderer does not expose, and aural/visual divergence is worse than silence.
If a later PR makes `style` visible, add its wording in that same PR.

Give each plot entity `<g>` `tabindex="0"`, `role="img"` and the label above. Add a focus-visible
CSS rule scoped to that group that changes the stroke of its child `<rect>` only while focused;
unfocused pixels must be unchanged. Existing `:focus-visible` on buttons stays as is.

### 1.3 Keyboard focus model for nodes

- **Every entity is a tab stop** (`tabindex="0"`). Verified maximum is 20 nodes in a scene, so the
  tab cost is bounded. Do **not** use roving tabindex / arrow-key navigation inside the SVG: arrows
  are the established global step shortcut and hijacking them would break requirement 3.
- Tab order stays DOM order: top bar → lesson header → prose/callout/changes → SVG nodes → panel
  cards → Back/Next. Links are never tab stops.
- While a diagram node has focus, `ArrowLeft`/`ArrowRight` still mean prev/next step (documented,
  intentional). Focus restoration in §2 then moves focus off the node.

### 1.4 Links without drowning the reader

2,801 links and 471 distinct labels make one tab stop or one utterance per link unusable. Use a
three-layer model:

1. Root `aria-label` carries the connection count (§1.1).
2. Each entity's label ends with a **relationship clause**, capped at **3** links that touch it:
   `Connections: exchanges data with DNS (where is shop.example?), arrow to Web Server, +2 more`.
   Use `heads` **and the current node's perspective**: `both` → "exchanges data with <other>";
   `end` or absent read from the **source** node → "arrow to <target>"; the same link read on the
   **target** node → "arrow from <source>" — saying "arrow to <target>" there points the wrong way.
   unlabeled → no parentheses. Skip links whose `from`/`to` key is missing from the scene (7 today).
3. One visually hidden `<div class="sr-only" id="diagram-detail-...">` inside `.diagram`, referenced
   by the SVG's `aria-describedby`, with a plain-text list of all entities and all valid links in
   reading order, labeled or not. It is not focusable and adds no tab stops; anyone who wants the
   full graph can read it in browse mode. Define the utility class as a 1×1 clipped absolutely-positioned box
   (`position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap`)
   so it changes no rendered pixel and no layout.

Acceptance: a screen-reader pass on `request-lifecycle#1` announces the step, the diagram summary,
and each of the 2 nodes with its single connection; a pass on `storage-engines#6` never announces
more than 3 relationships per node but can reach all 12 valid links in the hidden detail text (that
scene has 12 valid links and **0 labeled** ones — the original "12 labeled links" was a doc error).

---

## 2. Focus restoration matrix

Set focus **after** `innerHTML` is replaced and after `measureTop()` / `window.scrollTo(0,0)`, using
`focus({preventScroll:true})` so the existing scroll behaviour is unchanged. Add `tabindex="-1"` to
every programmatic target so this works in all browsers. Do not add focus rings to non-focused
targets; existing `:focus-visible` handles the visual state. Programmatic targets **keep** the global
`:focus-visible` ring when the browser applies it on a keyboard-initiated transition — do not
suppress it there. The `outline:none` exception is scoped to diagram nodes only, where the child
`<rect>` stroke is the indicator. Normalize `document.activeElement` before §4 pixel captures so a
legitimate focus ring is not misread as a visual regression.

| Transition | Focus target | Announcement |
|---|---|---|
| Next / Prev to prose or diagram step | `h1.ltitle` | step title |
| Next / Prev to quiz, exam or review step | `div.q-q` | the question |
| Answer (quiz or decision), correct or wrong | `.q-fb` with `role="status"` + `aria-live="polite"` | correctness line + why |
| Lesson finish → result card | `.resultcard h1.ltitle` | score headline |
| Lesson finish → home (single-quiz lesson) | resume/Continue row (see below) | where you are |
| Exam finish → result; Review finish → result | `.resultcard h1.ltitle` | score headline |
| Open lesson / Continue / Retake / Replay / Start exam / Review | destination step's `h1.ltitle` (or `q-q`) | destination title |
| Home button / Escape from lesson, exam, review or result | `.lrow` matching `S.last` (else `nextLesson()` id), else `.hero h1` | resume point |
| Theme toggle | re-focus `[data-act=theme]` in the re-rendered top bar | button keeps its label |
| Dismiss notice | view's main `h1` | returns to content |
| Locked lesson / "pick an answer" notice | the `.notice` element (already `role="status"`) | the notice text |

Do not let `renderHome({resume:true})` keep moving focus (current code deliberately doesn't); the
one-shot focus above is additive and uses `preventScroll` so the resume scroll and pulse still land.

Acceptance: tab through a full next → answer → next → finish → result → home cycle; focus is never
`BODY` after a transition, and the focused element is always in the viewport.

---

## 3. Keyboard model

- Keep `ArrowRight` / `ArrowLeft` for next/prev and `1`–`4` for answers; ignore repeats for arrows
  (`e.repeat`) so a held key cannot skip several steps. Modifiers remain ignored.
- `1`–`4` select on quiz **and decision** steps only while unanswered; no-op elsewhere. Native
  Enter/Space on focused choice buttons keeps working.
- `Escape` means "leave the activity": return to home from lesson, exam, review **and result**;
  no-op on home. Progress is already saved before any of these transitions. This extends today's
  lesson-only handler; it does not clear answers or XP.
- **Decision steps (future work):** none exist today. Add `type:"decision"` steps with quiz-like
  choices; evaluation belongs next to `answer()` in `app.js`, not in `course-quizzes.js` (which only
  declares `QUIZ_BANK`). Decisions do not award XP, do not cost or restore hearts, are excluded from
  `finishLesson()`'s score, `missedList()`, `isAnswered()` and `examPool()`, and are answered via the
  same `1`–`4` keys. Adding the step type means updating all five of those functions plus the
  keydown handler; include them in the same review. Store decisions in a migration-safe `S.decisions`
  field, never in `S.quiz`.

---

## 4. Visual non-regression: smoke-diff acceptance list

The module split must not change a rendered pixel. Compare screenshots with an exact pixel diff
(threshold 0) against a baseline captured from the current build, using the same browser, same
fonts and the protocol below. "Looks the same" is not an acceptance test.

### Capture protocol (do this before touching code)

1. Serve `http://127.0.0.1:8765/`; assert HTTP 200 and zero console errors.
2. Emulate `prefers-reduced-motion: reduce` so the splash, resume pulse, confetti and transitions
   are deterministic. Capture only after `#splash` is gone and `document.fonts.status === "loaded"`.
3. Seed `localStorage` to a fixed state before each capture (`boxes-and-arrows-v3` and
   `boxes-and-arrows-theme`); beware that `save()` runs at boot, so seed before navigation.
4. Fixed viewport and `deviceScaleFactor: 1` per case, `scrollTo(0,0)`, full-page PNG.
5. Exclude two known non-deterministic regions from pixel comparison and assert their DOM state
   separately: `.mascot-dock` (random success pop) and `canvas.confetti` (random particles, pass
   only; reduced motion already suppresses it). Everywhere else: zero differing pixels.
6. Also snapshot the DOM, ignoring only newly added `aria-*`, `tabindex`, `<title>`/`<desc>` attributes
   and `.sr-only` nodes. Text content, class names, element order and inline styles stay identical.

### Cases

| # | State | How to reach | Viewports | Extra assertions |
|---|---|---|---|---|
| 1 | Home, fresh | clear storage, load | 390×844, 1280×800 | 18 units, 71 rows, unit 1 open, others locked |
| 2 | Home with progress/resume | seed `done`, `last`, `exams` | 390, 1280 | resume row visible and centred under sticky chrome |
| 3 | Lesson prose step | open `request-lifecycle`, step 1/12 | 390, 1280 | sticky `.top`/`.lhead`, fixed `.lfoot` |
| 4 | Lesson quiz, unanswered | advance to step 10/12 | 390, 1280 | Next disabled |
| 5 | Quiz answered, correct and wrong | press `1` on a fresh profile twice | 390, 1280 | feedback colours, mascot excluded |
| 6 | Simple diagram | `request-lifecycle#1` (2 parts, 1 link) | 320, 390, 1280 | SVG root box identical |
| 7 | Dense diagram | `napkin-math#3` (zone + crowd) and `storage-engines#6` (12 links) | 390, 1280 | no overflow, line/box geometry identical |
| 8 | Special entities | `consistent-hashing#1` (ring), `vertical-horizontal#3` (ghost), `guarantees-tradeoffs#3` (panel-only) | 390, 1280 | ring/ghost not re-styled, panel-only renders no SVG |
| 9 | Result card, pass and fail | finish a 2-quiz lesson with 2/2 and 1/2 | 390, 1280 | confetti region excluded; missed list on fail |
| 10 | Exam | Home → Start exam (unit 1), first question and result | 390, 1280 | Back disabled on question 1, "Section exam" header |
| 11 | Review | Home → Review, first question and result | 390, 1280 | `Question N / M`, Back disabled |
| 12 | Theme toggle | same state in light and dark via `[data-act=theme]` | 390, 1280 | compare each theme to its own baseline; `data-theme`, `--top-h` and SVG palette fills unchanged |
| 13 | Breakpoint geometry | any diagram step | 320, 379, 380, 399, 400, 719, 720, 768, 1024 | `scrollWidth <= clientWidth`; no clipped text; SVG width 288/343/358/368/608 as measured; pixel diffs at 320, 390, 719, 720, 1280 |

**Fail conditions:** any pixel difference outside the two excluded regions; runtime counts differing
from §0; any console error; any script failing `node --check`; changed course content or script
load order. Re-run the whole list after each extraction step, not only at the end.

---

## 5. Product copy correction

`index.html` meta description at baseline ended "Free, no sign-up, works offline once loaded."
There is no service worker, no manifest and no offline cache; a reload offline fails (Google Fonts
are the only network dependency, and they are not guaranteed cached). The in-flight module-split
change has already deleted the claim, leaving "Free, no sign-up." — adopt the fuller wording below
(or keep that shorter version), but do not reintroduce any offline language.

> A mobile-first system design course: 71 step-by-step lessons with quick-check quizzes, drawn as
> boxes and arrows. Free, no sign-up, no install — everything runs in your browser.

"Everything runs in your browser" describes the actual architecture; "Progress is saved in this
browser" in the home footer is already accurate and stays.

If the offline claim is wanted later (P2), it is a real feature, not a wording change: add
`manifest.webmanifest` + a service worker that precaches `index.html`, all course scripts, `app.js`,
`styles.css` and the icon with versioned cache keys tied to the `?v=` tags; verify a reload in
DevTools Offline mode after first visit; only then change the copy to "works offline after your
first visit". Do not make that promise in this PR. Also note that if the module split drops
`file://` support, README and CLAUDE.md's "open index.html directly" instructions must be corrected
in the same PR — that is a copy consequence of the code decision, not of this spec.
