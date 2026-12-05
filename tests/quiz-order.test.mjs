import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {choiceOrder} from "../util.js";

/* Classic course globals, reproduced like course-data.test.mjs does. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const questions = Object.values(globalThis.QUIZ_BANK).flat();

test("choiceOrder is a stable permutation of the original option indices", () => {
  assert.equal(questions.filter((q) => !q.held).length, 110);
  assert.ok(questions.filter((q) => q.held).length >= 8 * 18, "R6: at least 8 held-out questions per unit");
  for (const q of questions) {
    const o = choiceOrder(q);
    assert.deepEqual([...o].sort(), [0, 1, 2, 3].slice(0, q.choices.length));
    assert.deepEqual(choiceOrder(q), o, "same question, same order every time");
  }
});

test("correct answers are spread across all four displayed slots", () => {
  const slots = [0, 0, 0, 0];
  for (const q of questions) slots[choiceOrder(q).indexOf(q.choices.findIndex((c) => c.ok))]++;
  /* Before R1 the correct answer sat in slot 1 or 2 for 85 of 90 questions. */
  const even = questions.length / 4;
  for (const n of slots) assert.ok(Math.abs(n - even) <= even * 0.25, "slot counts " + slots.join("/"));
});

test("the order does not depend on the saved pick, so old progress still maps", () => {
  const q = questions[0];
  const picked = q.choices.findIndex((c) => !c.ok);
  const before = choiceOrder(q);
  assert.deepEqual(choiceOrder({q: q.q, choices: q.choices.slice()}), before);
  assert.ok(before.includes(picked));
});

/* Renderer: shuffled display order and the feedback for a wrong pick. */
const {quizHTML} = await import("../render/quiz-view.js");
const {S} = await import("../state.js");

function slotsOf(html) {
  return [...html.matchAll(/data-i="(\d)"[^>]*><span class="q-key">(\d)</g)].map((m) => [+m[1], +m[2]]);
}

test("quizHTML shows choices in the shuffled order with matching number keys", () => {
  const q = questions[0];
  delete S.quiz["t#0"];
  const html = quizHTML({qk: "t#0", quiz: q});
  const slots = slotsOf(html);
  assert.deepEqual(slots.map((s) => s[0]), choiceOrder(q), "data-i follows choiceOrder");
  assert.deepEqual(slots.map((s) => s[1]), [1, 2, 3, 4], "visible keys are the display slots");
  assert.ok(!html.includes("Your pick"), "no feedback before answering");
});

test("a wrong pick shows its own reason, then the correct answer's", () => {
  const q = questions[0];
  const wrong = q.choices.findIndex((c) => !c.ok), right = q.choices.findIndex((c) => c.ok);
  S.quiz["t#1"] = {picked: wrong, ok: false};
  const html = quizHTML({qk: "t#1", quiz: q});
  assert.ok(html.includes("<b>Your pick:</b> " + q.choices[wrong].why));
  assert.ok(html.includes("<b>The answer:</b> " + q.choices[right].why));
  assert.ok(html.indexOf("Your pick") < html.indexOf("The answer"));
  delete S.quiz["t#1"];
});

test("a correct pick keeps the single explanation", () => {
  const q = questions[0];
  const right = q.choices.findIndex((c) => c.ok);
  S.quiz["t#2"] = {picked: right, ok: true};
  const html = quizHTML({qk: "t#2", quiz: q});
  assert.ok(html.includes("Correct! +10 XP") && html.includes(q.choices[right].why));
  assert.ok(!html.includes("Your pick"));
  delete S.quiz["t#2"];
});

test("the correct option is the unique longest in no more than 35% of questions (R1b)", () => {
  const longest = questions.filter((q) => {
    const L = q.choices.map((c) => c.t.length), max = Math.max(...L);
    const ok = q.choices.findIndex((c) => c.ok);
    return L[ok] === max && L.filter((n) => n === max).length === 1;
  }).length;
  assert.ok(longest / questions.length <= 0.35, longest + " of " + questions.length + " correct options are the longest");
});
