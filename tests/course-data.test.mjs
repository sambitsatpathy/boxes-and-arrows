import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {diagramLayout, linkGeometry} from "../diagram.js";

/* Course files are classic globals in a fixed order. Reproduce the browser
   script scope with vm.runInThisContext rather than require() (per the static
   frontend skill: require() would isolate each file's globals). */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const units = globalThis.COURSE_UNITS;
const lessons = globalThis.COURSE_LESSONS;
const bank = globalThis.QUIZ_BANK;

test("course bundles load in classic-global order with the reviewed counts", () => {
  assert.equal(units.length, 18);
  assert.equal(Object.keys(lessons).length, 71);
  assert.ok(bank && Object.keys(bank).length > 0);
  let steps = 0, quizSteps = 0, scenes = 0, links = 0, pts = 0;
  const styles = {};
  Object.values(lessons).forEach((L) => L.steps.forEach((s) => {
    steps++; if (s.quiz) quizSteps++;
    if (s.scene && s.scene.entities && s.scene.entities.length) scenes++;
    (s.scene && s.scene.links || []).forEach((l) => {
      links++; if (l.pts) pts++;
      if (l.style) styles[l.style] = (styles[l.style] || 0) + 1;
    });
  }));
  assert.equal(steps, 905);
  assert.equal(quizSteps, 110);
  assert.equal(scenes, 795);
  assert.equal(links, 2801);
  assert.equal(pts, 2045);
  assert.deepEqual(styles, {off: 67, dashed: 104, beat: 26, cut: 11});
});

test("authored geometry preserves every link's pts/style and skips the 7 dangling refs", () => {
  let preserved = 0, dangling = 0, styled = 0, seenPts = 0;
  Object.values(lessons).forEach((L) => L.steps.forEach((s) => {
    if (!s.scene || !s.scene.links || !s.scene.links.length) return;
    const layout = diagramLayout(s.scene);
    s.scene.links.forEach((l) => {
      const g = linkGeometry(layout, l, {authored: true});
      if (l.pts) seenPts++;
      if (!g.valid) { dangling++; assert.equal(g.reason, "dangling"); return; }
      if (l.pts) { preserved++; assert.ok(g.points.length >= 2); }
      if (l.style) { styled++; assert.equal(g.style, l.style); }
      g.points.forEach((p) => {
        assert.ok(Number.isFinite(p[0]) && Number.isFinite(p[1]),
          "resolved waypoints must be finite SVG coordinates");
      });
    });
  }));
  assert.equal(seenPts, 2045);
  assert.equal(preserved, 2038, "7 of the authored-pts links are the dangling ones");
  assert.equal(styled, 208);
  assert.equal(dangling, 7);
});
