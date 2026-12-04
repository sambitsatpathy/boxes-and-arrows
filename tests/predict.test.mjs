import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {choiceOrder} from "../util.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const bank = globalThis.PREDICT_BANK;
const attached = Object.values(globalThis.COURSE_LESSONS).flatMap((L) => L.steps.filter((s) => s.predict));

test("every prediction attaches to a Case step, with one right answer and a reason on each option", () => {
  let n = 0;
  for (const [id, m] of Object.entries(bank)) {
    for (const [title, p] of Object.entries(m)) {
      n++;
      const step = globalThis.COURSE_LESSONS[id].steps.find((s) => s.title === title);
      assert.ok(step && step.predict === p, id + " :: " + title + " is not attached");
      assert.ok(/^Case:/.test(title), title + " is not a Case step");
      assert.equal(p.choices.filter((c) => c.ok).length, 1, title + " needs exactly one right answer");
      assert.ok(p.choices.length >= 3 && p.choices.every((c) => c.t && c.why), title + " needs 3+ options with reasons");
      assert.ok(!step.quiz, "a prediction must not sit on a quiz step");
    }
  }
  assert.equal(attached.length, n);
  assert.ok(n >= 15);
});

test("predictions stay out of the quiz bank, so exams and review never see them", () => {
  const all = JSON.stringify(globalThis.QUIZ_BANK);
  for (const s of attached) assert.ok(!all.includes(JSON.stringify(s.predict.q)));
});

test("the right answer is not always the longest option", () => {
  const longest = attached.filter((s) => {
    const L = s.predict.choices.map((c) => c.t.length), max = Math.max(...L);
    return s.predict.choices.find((c) => c.ok).t.length === max && L.filter((x) => x === max).length === 1;
  }).length;
  assert.ok(longest / attached.length <= 0.5 || attached.length < 8, longest + " of " + attached.length);
});

const {predictHTML, predictFeedbackHTML, predictState, predictKey} = await import("../render/quiz-view.js");
const {session} = await import("../state.js");

test("the prompt shows options in the stable shuffled order and a skip button", () => {
  const st = attached[0];
  const html = predictHTML(st);
  const ids = [...html.matchAll(/data-act="predict" data-i="(\d)"/g)].map((m) => +m[1]);
  assert.deepEqual(ids, choiceOrder(st.predict));
  assert.ok(html.includes('data-act="reveal"') && html.includes("Predict first"));
});

test("feedback names the guess and the real break on a miss, and praises a hit", () => {
  const st = attached[0], p = st.predict;
  const right = p.choices.findIndex((c) => c.ok), wrong = p.choices.findIndex((c) => !c.ok);
  const hit = predictFeedbackHTML(st, {picked: right});
  assert.ok(hit.includes("You called it") && hit.includes('class="q-fb good"'));
  const miss = predictFeedbackHTML(st, {picked: wrong});
  assert.ok(miss.includes("<b>Your guess:</b>") && miss.includes("<b>What breaks:</b>") && miss.includes('class="q-fb bad"'));
  assert.equal(predictFeedbackHTML(st, {picked: -1}), "", "skipping shows no verdict");
});

test("predictState is null for ordinary steps and pending until a choice is recorded", () => {
  assert.equal(predictState({title: "x"}), null);
  const st = attached[0];
  session.curId = "caching"; session.step = 6; delete session.predicted[predictKey()];
  assert.deepEqual(predictState(st), {picked: null});
  session.predicted[predictKey()] = {picked: 1};
  assert.equal(predictState(st).picked, 1);
  delete session.predicted[predictKey()];
});
