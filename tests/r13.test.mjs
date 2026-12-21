import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {lookupTerm} from "../glossary.js";
import {boldMd} from "../util.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const {reviewPool, FLAT, LESSONS, BANK, UNITS} = await import("../state.js");
const {decorateTerms, termPopoverHTML} = await import("../render/lesson.js");

/* ---------- fresh-learner review scope ---------- */
const flat = [
  {id: "a", ui: 0, li: 0}, {id: "b", ui: 0, li: 1},
  {id: "c", ui: 1, li: 0}, {id: "d", ui: 2, li: 0}
];
const lessons = {
  a: {steps: [{quiz: {}, qk: "a#0"}, {title: "no quiz"}]},
  b: {steps: [{quiz: {}, qk: "b#0"}]},
  c: {steps: [{quiz: {}, qk: "c#0"}]},
  d: {steps: [{quiz: {}, qk: "d#0"}]}
};
const bank = {d: [{held: false}, {held: true}]}; /* held entries append after inline ones */
const onlyFirst = (ui) => ui === 0;

test("fresh learner review pool is scoped to unlocked units", () => {
  const pool = reviewPool(flat, lessons, bank, {}, {}, onlyFirst);
  assert.deepEqual(pool.map((p) => p.qk), ["a#0", "b#0"]);
});

test("done or boxed questions keep the old pool, held-out boxed included", () => {
  const done = reviewPool(flat, lessons, bank, {c: true}, {}, onlyFirst);
  assert.deepEqual(done.map((p) => p.qk), ["c#0"]);
  const boxed = reviewPool(flat, lessons, bank, {}, {"d#1": {box: 0, due: "2026-12-21"}}, onlyFirst);
  assert.deepEqual(boxed.map((p) => p.qk), ["d#1"], "boxed held-out question joins the pool");
});

test("real course: fresh pool is Foundations only", () => {
  const pool = reviewPool(FLAT, LESSONS, BANK, {}, {}, (ui) => ui === 0);
  assert.ok(pool.length > 0);
  const foundations = new Set(UNITS[0].lessons.map((l) => l.id));
  pool.forEach((p) => assert.ok(foundations.has(p.qk.split("#")[0]), p.qk));
});

/* ---------- glossary term lookup ---------- */
test("lookupTerm resolves case, plurals, parentheticals and aliases", () => {
  assert.equal(lookupTerm("DNS").t, "DNS");
  assert.equal(lookupTerm("dns").t, "DNS");
  assert.equal(lookupTerm("percentiles").t, "Percentile (p99)");
  assert.equal(lookupTerm("p99").t, "Percentile (p99)");
  assert.equal(lookupTerm("write-ahead log").t, "Write-ahead log (WAL)");
  assert.equal(lookupTerm("WAL").t, "Write-ahead log (WAL)");
  assert.equal(lookupTerm("pub/sub").t, "Publish/subscribe");
  assert.equal(lookupTerm("idempotent").t, "Idempotency");
  assert.equal(lookupTerm("idempotency key").t, "Idempotency");
  assert.equal(lookupTerm("cursor").t, "Cursor pagination");
  assert.equal(lookupTerm("cache").t, "Cache", "exact beats Cache stampede");
  assert.equal(lookupTerm("cache stampede").t, "Cache stampede");
});

test("lookupTerm leaves unknown and generic terms alone", () => {
  assert.equal(lookupTerm("passkey"), null);
  assert.equal(lookupTerm("token"), null, "must not resolve to Token bucket");
  assert.equal(lookupTerm("log"), null);
  assert.equal(lookupTerm(""), null);
  assert.equal(lookupTerm(null), null);
});

test("decorateTerms buttons known terms and leaves unknown spans unchanged", () => {
  const html = decorateTerms('<p>A <span class="term">DNS</span> lookup and a <span class="term">passkey</span>.</p>');
  assert.match(html, /<button type="button" class="term term-btn" data-act="term" data-term="DNS"/);
  assert.match(html, /aria-haspopup="dialog" aria-expanded="false"/);
  assert.ok(html.includes('<span class="term">passkey</span>'));
});

test("term popover shows definition, close button and locked lesson as text", () => {
  const g = lookupTerm("DNS"); /* taught in unit 2, locked for a fresh learner */
  const html = termPopoverHTML(g);
  assert.match(html, /role="dialog"/);
  assert.match(html, /data-act="termclose"/);
  assert.ok(html.includes(g.d));
  assert.match(html, /locked for now/);
  assert.doesNotMatch(html, /data-act="openlesson"/);
});

test("term popover links the teaching lesson when its unit is unlocked", () => {
  const g = lookupTerm("Latency"); /* Foundations, always unlocked */
  const html = termPopoverHTML(g);
  assert.match(html, /data-act="openlesson" data-id="latency-throughput"/);
});

/* ---------- panel bold markdown ---------- */
test("boldMd renders **bold** after escaping", () => {
  assert.equal(boldMd("PhotoShare: **10M** daily active users"),
    "PhotoShare: <b>10M</b> daily active users");
  assert.equal(boldMd("**1M** photos, **2 TB** per day"),
    "<b>1M</b> photos, <b>2 TB</b> per day");
  assert.equal(boldMd("plain line"), "plain line");
  assert.equal(boldMd("unclosed **bold"), "unclosed **bold");
});

test("boldMd cannot inject markup", () => {
  const out = boldMd('<img src=x onerror="alert(1)"> **safe**');
  assert.doesNotMatch(out, /<img/);
  assert.ok(out.includes("&lt;img"));
  assert.ok(out.includes("<b>safe</b>"));
});
