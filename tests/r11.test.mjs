import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {lookupTerm} from "../glossary.js";

/* R11: units 13-18 ("Build the Giants") brought into the house style of
   units 1-12. These tests pin the measurable invariants of that style so
   later content edits cannot quietly drift back to book-report voice. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const units = globalThis.COURSE_UNITS.slice(12);
const lessons = globalThis.COURSE_LESSONS;
const bank = globalThis.QUIZ_BANK;
const strip = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const wordCount = (s) => strip(s).split(/\s+/).filter(Boolean).length;

test("R11: every unit 13-18 lesson has a Case step with a prediction", () => {
  for (const u of units) for (const li of u.lessons) {
    const cases = lessons[li.id].steps.filter((s) => /^Case:/.test(s.title));
    assert.ok(cases.length >= 1, li.id + " has no Case step");
    for (const c of cases) assert.ok(c.predict, li.id + " :: " + c.title + " has no predict prompt");
  }
});

test("R11: summaries are short and recaps use takeaways", () => {
  for (const u of units) for (const li of u.lessons) {
    const l = lessons[li.id];
    assert.ok(wordCount(l.summary) <= 24, li.id + " summary is " + wordCount(l.summary) + " words");
    const recap = l.steps[l.steps.length - 1];
    assert.equal(recap.chapter, "recap", li.id);
    assert.ok(recap.body.join(" ").includes('class="takeaways"'), li.id + " recap has no takeaways list");
  }
});

test("R11: no guide meta-voice in body prose; source credit at most twice per lesson", () => {
  for (const u of units) for (const li of u.lessons) {
    let src = 0;
    for (const s of lessons[li.id].steps) for (const b of s.body || []) {
      if (b.includes('class="src"')) { src++; continue; }
      assert.ok(!/\bguide\b|ByteByteGo/i.test(strip(b)),
        li.id + " :: " + s.title + " talks about the guide instead of teaching");
    }
    assert.ok(src >= 1 && src <= 2, li.id + " has " + src + " src credits");
  }
});

test("R11: glossary term markup is present and resolves", () => {
  for (const u of units) for (const li of u.lessons) {
    const terms = lessons[li.id].steps.flatMap((s) => s.body || [])
      .flatMap((b) => [...b.matchAll(/<span class="term">([^<]+)<\/span>/g)].map((m) => m[1]));
    assert.ok(terms.length >= 3, li.id + " has only " + terms.length + " term spans");
    for (const t of terms) assert.ok(lookupTerm(t), li.id + " term does not resolve: " + t);
  }
});

test("R11: chapter arc includes problem and solution; step length is in house range", () => {
  for (const u of units) for (const li of u.lessons) {
    const l = lessons[li.id];
    const chapters = l.steps.map((s) => s.chapter);
    assert.ok(chapters.includes("problem"), li.id + " has no problem step");
    assert.ok(chapters.includes("solution"), li.id + " has no solution step");
    const words = l.steps.reduce((n, s) => n + (s.body || []).reduce((m, b) => m + wordCount(b), 0), 0);
    assert.ok(words / l.steps.length <= 62,
      li.id + " averages " + Math.round(words / l.steps.length) + " words/step");
  }
});

test("R11: compare tables have real headers, not splintered letters", () => {
  for (const u of units) for (const li of u.lessons) {
    for (const s of lessons[li.id].steps) for (const b of s.body || []) {
      assert.ok(!/<th>[A-Za-z]<\/th><th>[A-Za-z]<\/th>/.test(b),
        li.id + " :: " + s.title + " has a splintered table header");
    }
  }
});

test("R11: correct quiz option is not usually the longest in units 13-18", () => {
  let total = 0, longest = 0;
  for (const u of units) for (const li of u.lessons) {
    for (const q of bank[li.id] || []) {
      total++;
      const lens = q.choices.map((c) => c.t.length), max = Math.max(...lens);
      if (q.choices.find((c) => c.ok).t.length === max && lens.filter((x) => x === max).length === 1) longest++;
      assert.ok(q.choices.every((c) => c.why), li.id + " has an option without a reason");
    }
  }
  assert.ok(longest / total <= 0.35, longest + " of " + total + " correct options are uniquely longest");
});
