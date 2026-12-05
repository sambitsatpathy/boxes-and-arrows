import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const {examPool, EXAM_MIN, UNITS} = await import("../state.js");
const heldIn = (ui) => UNITS[ui].lessons.flatMap((l) => (globalThis.QUIZ_BANK[l.id] || []).filter((q) => q.held));

test("held-out questions are never injected as lesson steps", () => {
  for (const [id, L] of Object.entries(globalThis.COURSE_LESSONS)) {
    for (const s of L.steps) if (s.quiz) assert.ok(!s.quiz.held, id + " shows a held-out question inline");
  }
});

test("held questions have one right answer and a reason on every option", () => {
  for (const qs of Object.values(globalThis.QUIZ_BANK)) {
    for (const q of qs.filter((x) => x.held)) {
      assert.equal(q.choices.filter((c) => c.ok).length, 1, q.q);
      assert.ok(q.choices.every((c) => c.t && c.why), q.q);
    }
  }
});

test("a unit with at least EXAM_MIN held questions is examined on held questions only", () => {
  const ui = UNITS.findIndex((_, i) => heldIn(i).length >= EXAM_MIN);
  assert.ok(ui >= 0, "at least one unit has a full held-out pool");
  const pool = examPool(ui);
  assert.equal(pool.length, heldIn(ui).length);
  assert.ok(pool.every((p) => p.quiz.held));
});

test("a unit with fewer held questions is topped up to EXAM_MIN from inline ones", () => {
  const ui = UNITS.findIndex((_, i) => heldIn(i).length > 0 && heldIn(i).length < EXAM_MIN);
  if (ui < 0) return;
  const pool = examPool(ui);
  assert.ok(pool.length >= EXAM_MIN);
  assert.ok(pool.filter((p) => p.quiz.held).length === heldIn(ui).length);
});

test("exam keys are namespaced, unique and point back at the source question", () => {
  for (let ui = 0; ui < UNITS.length; ui++) {
    const pool = examPool(ui), keys = pool.map((p) => p.qk);
    assert.equal(new Set(keys).size, keys.length);
    for (const p of pool) {
      assert.ok(p.qk.startsWith("__exam__" + UNITS[ui].id + "::"), p.qk);
      assert.ok(p.qk.endsWith("::" + p.srcQk), p.qk);
    }
  }
});

test("every unit still has a pool of at least 2 questions", () => {
  for (let ui = 0; ui < UNITS.length; ui++) assert.ok(examPool(ui).length >= 2, UNITS[ui].id);
});

test("every unit has at least EXAM_MIN held-out questions (R6)", () => {
  for (let ui = 0; ui < UNITS.length; ui++) assert.ok(heldIn(ui).length >= EXAM_MIN, UNITS[ui].id + " has " + heldIn(ui).length);
});

test("every question has a valid goal tag and every lesson has at least four questions (R5)", () => {
  for (const [id, qs] of Object.entries(globalThis.QUIZ_BANK)) {
    assert.ok(qs.length >= 4, id + " has only " + qs.length);
    for (const q of qs) {
      assert.ok(Number.isInteger(q.goal) && q.goal >= 0 && q.goal < globalThis.COURSE_LESSONS[id].goals.length, id + ": " + q.q.slice(0, 40));
    }
  }
});
