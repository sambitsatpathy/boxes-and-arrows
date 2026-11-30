# Phase 2 parity report — Next static export

Generated 2026-11-30T04:09:19.605Z from `http://127.0.0.1:8768/` (served `out/`) against the frozen legacy fixtures in `tests/fixtures/`.

## Result

41/41 checks passed.

## Checks

| Check | Result | Detail |
|---|---|---|
| STATIC_SHELL_IDS | PASS | app,splash,mascot-inner |
| STATIC_SHELL_ARIA_META | PASS | splash/ARIA/title/description/theme/favicon/fonts |
| STATIC_SCRIPT_ORDER | PASS | /course.js?v=2 -> /course-judgement.js?v=1 -> /course-enhance.js?v=1 -> /course-unit13.js?v=1 -> /course-unit14.js?v=1 -> /course-unit15.js?v=1 -> /course-unit16.js?v=1 -> /course-unit17.js?v=1 -> /course-unit18.js?v=1 -> /course-quizzes.js |
| NO_BEFORE_INTERACTIVE_CALLBACKS | PASS | layout.tsx |
| CLIENT_ONLY_BOOTSTRAP | PASS | AppBoot.tsx: dynamic(..., { ssr: false }) |
| ASSET /course.js?v=2 | PASS | HTTP 200, 894369 bytes, public copy 894369 |
| ASSET /course-judgement.js?v=1 | PASS | HTTP 200, 27171 bytes, public copy 27171 |
| ASSET /course-enhance.js?v=1 | PASS | HTTP 200, 77505 bytes, public copy 77505 |
| ASSET /course-unit13.js?v=1 | PASS | HTTP 200, 43268 bytes, public copy 43268 |
| ASSET /course-unit14.js?v=1 | PASS | HTTP 200, 57528 bytes, public copy 57528 |
| ASSET /course-unit15.js?v=1 | PASS | HTTP 200, 56310 bytes, public copy 56310 |
| ASSET /course-unit16.js?v=1 | PASS | HTTP 200, 65253 bytes, public copy 65253 |
| ASSET /course-unit17.js?v=1 | PASS | HTTP 200, 54099 bytes, public copy 54099 |
| ASSET /course-unit18.js?v=1 | PASS | HTTP 200, 60904 bytes, public copy 60904 |
| ASSET /course-quizzes.js?v=7 | PASS | HTTP 200, 42383 bytes, public copy 42383 |
| ASSET /file-notice.js?v=1 | PASS | HTTP 200, 937 bytes, public copy 937 |
| ASSET /app.js?v=26 | PASS | HTTP 200, 5645 bytes, public copy 5645 |
| ASSET /styles.css?v=22 | PASS | HTTP 200, 26880 bytes, public copy 26880 |
| ASSET /favicon.svg | PASS | HTTP 200, 506 bytes, public copy 506 |
| DOM_SNAPSHOT home | PASS | 31941 chars, exact match |
| DOM_SNAPSHOT lessonProse | PASS | 3886 chars, exact match |
| DOM_SNAPSHOT quiz | PASS | 2726 chars, exact match |
| DOM_SNAPSHOT result | PASS | 2424 chars, exact match |
| SNAPSHOT_REQUESTS | PASS | none |
| SPRITE_RENDERED_BYTE_PARITY | PASS | {"source":30,"served":30,"idsEqual":true,"allNeeded":true,"domByteForByte":true,"firstDiffAt":-1} |
| DIAGRAM_SR_CONTRACT | PASS | {"focus":"H1.ltitle","role":"group","label":"Diagram for step 2 of 12, \"Find the address (DNS)\": 2 parts, 1 connection.","describedBy":"diagram-detail-2","detail":true,"nodes":2,"titleOrDesc":false} |
| FOCUS open lesson | PASS | expected .ltitle, got H1.ltitle "Users say the shop feels slow" |
| FOCUS next to prose | PASS | expected .ltitle, got H1.ltitle "Find the address (DNS)" |
| FOCUS prev to prose | PASS | expected .ltitle, got H1.ltitle "Users say the shop feels slow" |
| FOCUS next to quiz | PASS | expected .q-q, got DIV.q-q "Round-trip time (RTT) is set mainly by…" |
| FOCUS answer feedback | PASS | expected .q-fb, got DIV.q-fb bad "Not quite — the answer is: distance and the netw" |
| FOCUS notice on unanswered quiz | PASS | expected .notice, got DIV.notice "Pick an answer to continue." |
| FOCUS dismiss notice | PASS | expected .lbody h1, got H1.ltitle "Quick check" |
| FOCUS finish lesson to result | PASS | expected .resultcard h1.ltitle, got H1.ltitle "2 / 2 correct" |
| FOCUS home button | PASS | expected .lrow[data-id="request-lifecycle"], got BUTTON.lrow next "1How a Request Travels10 min · beginner · 12 ste" |
| FOCUS Escape from lesson | PASS | expected .lrow[data-id="request-lifecycle"], got BUTTON.lrow next "1How a Request Travels10 min · beginner · 12 ste" |
| FOCUS Escape from result | PASS | expected .lrow[data-id="request-lifecycle"], got BUTTON.lrow done "1How a Request Travels10 min · beginner · 12 ste" |
| FOCUS theme toggle | PASS | expected [data-act="theme"], got BUTTON.iconbtn "" |
| FOCUS start exam | PASS | expected .q-q, got DIV.q-q "Round-trip time (RTT) is set mainly by…" |
| FOCUS start review | PASS | expected .q-q, got DIV.q-q "Which EVCache use makes the cache the only store" |
| FAILED_REQUESTS | PASS | none |

Legacy gates run separately against :8765 (13/13 tests, smoke 4/4, pixels 40/40); no re-baseline.
