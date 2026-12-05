import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {backfillExams} from "../storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const units = globalThis.COURSE_UNITS, lessons = globalThis.COURSE_LESSONS;
const unitOf = (id) => units.findIndex((u) => u.lessons.some((l) => l.id === id));

test("R7: topics sit before the lessons that rely on them", () => {
  assert.ok(unitOf("dns") < unitOf("request-lifecycle") + 2 && unitOf("dns") < unitOf("load-balancing"));
  assert.ok(unitOf("api-gateway") < unitOf("load-balancing") + 1);
  assert.ok(unitOf("idempotency") <= unitOf("timeouts-retries") && unitOf("idempotency") < unitOf("payment-system-design"));
  assert.equal(unitOf("idempotency"), unitOf("timeouts-retries"));
});

test("R7: Data & Storage is split and no unit is oversized", () => {
  assert.ok(units.some((u) => u.id === "data") && units.some((u) => u.id === "distributed-data"));
  for (const u of units) assert.ok(u.lessons.length <= 8, u.id + " has " + u.lessons.length);
  assert.equal(units.map((u) => u.id).includes("patterns"), false);
});

test("R7: unit numbers run 01..18 in order and every lesson sits in exactly one unit", () => {
  units.forEach((u, i) => assert.equal(Number(u.num), i + 1, u.id));
  const ids = units.flatMap((u) => u.lessons.map((l) => l.id));
  assert.equal(ids.length, new Set(ids).size);
  assert.equal(ids.length, Object.keys(lessons).length);
});

test("R7: every 'Next up' callout names the lesson that now follows it", () => {
  const order = units.flatMap((u) => u.lessons.map((l) => l.id));
  const title = (id) => lessons[id].title;
  order.forEach((id, i) => {
    lessons[id].steps.forEach((s) => {
      const m = s.callout && /^Next up: <b>(.*?)<\/b>/.exec(s.callout.text);
      if (!m) return;
      const want = m[1].replace(/&amp;/g, "&").toLowerCase();
      const first = (t) => t.toLowerCase().replace(/[^a-z0-9& ]/g, "").split(" ")[0];
      const matches = (x) => title(x).toLowerCase().startsWith(want) || first(title(x)) === first(want);
      const target = matches(order[i + 1]) ? order[i + 1] : order.find(matches);
      assert.ok(target, id + " points at an unknown lesson: " + m[1]);
      assert.equal(order[i + 1], target, id + " says next is " + m[1] + " but " + order[i + 1] + " follows");
    });
  });
});

test("migration: a learner who had reached later units is not locked out of reordered ones", () => {
  const done = {};
  // Old progress: all of foundations, scaling and the old 'data' unit, but nothing in the new networking unit.
  for (const id of ["request-lifecycle", "latency-throughput", "napkin-math", "vertical-horizontal", "load-balancing", "stateless", "caching", "cdn", "sql-nosql", "indexes"]) done[id] = true;
  const s = backfillExams({done, exams: {foundations: {passed: true}, scaling: {passed: true}}}, units);
  assert.equal(s.exams.networking.passed, true, "networking has no record but later progress exists");
  assert.equal(s.exams.networking.migrated, true);
});

test("migration: never overrides a recorded failure and never invents progress", () => {
  const failed = backfillExams({done: {"cdn": true}, exams: {networking: {passed: false, correct: 3, total: 12}}}, units);
  assert.equal(failed.exams.networking.passed, false);
  const fresh = backfillExams({done: {}, exams: {}}, units);
  assert.deepEqual(fresh.exams, {});
  const early = backfillExams({done: {"request-lifecycle": true}, exams: {}}, units);
  assert.equal(early.exams.networking, undefined, "units after the learner's progress stay locked");
  assert.equal(early.exams.scaling, undefined);
});
