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

/* ---------- R5: typed, goal-tagged questions ---------- */
const typed = Object.entries(globalThis.QUIZ_BANK).flatMap(([id, qs]) => qs.map((q, i) => ({id, i, q}))).filter((x) => x.q.kind);
const KINDS = ["estimate", "order", "diagram", "tradeoff", "diagnose"];

test("typed questions have a known kind, a real lesson goal, one right answer and a reason per option", () => {
  assert.ok(typed.length >= 20);
  for (const {id, i, q} of typed) {
    const L = globalThis.COURSE_LESSONS[id], name = id + "#" + i;
    assert.ok(KINDS.includes(q.kind), name + " kind " + q.kind);
    assert.ok(Number.isInteger(q.goal) && L.goals[q.goal], name + " needs a goal that exists");
    assert.equal(q.choices.filter((c) => c.ok).length, 1, name);
    assert.ok(q.choices.length >= 3 && q.choices.every((c) => c.t && c.why), name);
  }
});

test("a diagram question carries the scene of the step it points at", () => {
  const withScene = typed.filter((x) => x.q.sceneStep != null);
  assert.ok(withScene.length >= 3);
  for (const {id, q} of withScene) {
    assert.ok(q.scene && q.scene.entities.length, id + " scene missing");
    assert.equal(q.kind, "diagram");
  }
});

const {quizHTML} = await import("../render/quiz-view.js");
const {S, goalFor} = await import("../state.js");

test("goalFor finds the tagged goal for lesson, exam and review keys, and null when untagged", () => {
  const {id, i, q} = typed[0], g = globalThis.COURSE_LESSONS[id].goals[q.goal];
  assert.equal(goalFor(id + "#" + i).text, g.text);
  assert.equal(goalFor("__exam__u1::" + id + "#" + i).text, g.text);
  assert.ok(goalFor(id + "#0"), "original questions are tagged too (R5)");
  assert.equal(goalFor(id + "#999"), null, "an index past the bank has no goal");
  assert.equal(goalFor("nope#3"), null);
});

test("a miss names the goal to revisit; a hit does not; the kind chip shows", () => {
  const {id, i, q} = typed.find((x) => x.q.kind === "estimate");
  const wrong = q.choices.findIndex((c) => !c.ok), right = q.choices.findIndex((c) => c.ok);
  const qk = id + "#" + i, st = {qk, quiz: q};
  assert.ok(quizHTML(st).includes("Estimate"));
  S.quiz[qk] = {picked: wrong, ok: false};
  const miss = quizHTML(st);
  assert.ok(miss.includes("Goal to revisit:") && miss.includes(globalThis.COURSE_LESSONS[id].goals[q.goal].text));
  S.quiz[qk] = {picked: right, ok: true};
  assert.ok(!quizHTML(st).includes("Goal to revisit"));
  delete S.quiz[qk];
});

test("a diagram question renders its picture", () => {
  const {id, i, q} = typed.find((x) => x.q.kind === "diagram");
  delete S.quiz[id + "#" + i];
  const html = quizHTML({qk: id + "#" + i, quiz: q});
  assert.ok(html.includes("<svg") && html.includes("Read the diagram"));
});
