import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {diagramLayout, linkGeometry, placeLabels, diagramSVG, entityBox} from "../diagram.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const scenes = Object.values(globalThis.COURSE_LESSONS).flatMap((L) => L.steps)
  .map((s) => s.scene).filter((sc) => sc && sc.entities && sc.entities.length);

function geomsOf(L) {
  return L.links.map((l) => {
    const g = linkGeometry(L, l, {authored: false});
    if (!g.valid) return null;
    return {g, pts: [[g.x1, g.y1], [g.x2, g.y2]], mx: (g.x1 + g.x2) / 2, my: (g.y1 + g.y2) / 2, label: l.label};
  });
}

test("no link label overlaps a box, a caption, another label or leaves the canvas (all scenes)", () => {
  let labels = 0; const bad = [];
  const warn = console.warn; console.warn = () => {};
  try {
    scenes.forEach((sc, n) => {
      const L = diagramLayout(sc); if (!L.plot.length) return;
      placeLabels(L, geomsOf(L)).forEach((p) => {
        if (!p) return;
        labels++;
        if (p.score >= 500) bad.push(n + ":" + p.lines.join(" / "));
      });
    });
  } finally { console.warn = warn; }
  assert.ok(labels > 700, "expected the whole course to be checked, saw " + labels);
  assert.deepEqual(bad, []);
});

test("a label with nothing in its way keeps its classic spot (midpoint, 7px above the line)", () => {
  const sc = {entities: [{k: "a", type: "block", x: 0, y: 0, label: "A"}, {k: "b", type: "block", x: 400, y: 0, label: "B"}],
    links: [{from: "a", to: "b", label: "go"}]};
  const L = diagramLayout(sc), [g] = geomsOf(L), [p] = placeLabels(L, [g]);
  assert.equal(p.cx, g.mx);
  assert.equal(p.by, g.my - 7);
  assert.equal(p.lines.length, 1);
  assert.match(diagramSVG(sc, {warn: false}), />go<\/text>/);
});

test("two links with long labels end up on different spots", () => {
  const sc = {entities: [{k: "a", type: "block", x: 0, y: 0, label: "A"}, {k: "b", type: "block", x: 100, y: 0, label: "B"}],
    links: [{from: "a", to: "b", label: "one long label here"}, {from: "b", to: "a", label: "another long label"}]};
  const L = diagramLayout(sc), [p, q] = placeLabels(L, geomsOf(L));
  assert.ok(p.cx !== q.cx || p.by !== q.by);
  assert.ok(p.score < 500 && q.score < 500);
});

test("boxes stay inside the canvas in (almost) every scene, so edge boxes are not cut off", () => {
  let clipped = 0;
  scenes.forEach((sc) => {
    const L = diagramLayout(sc); if (!L.plot.length) return;
    const bad = L.plot.some((e) => {
      if (e.type === "zone") return false;
      const b = entityBox(e, L);
      return b.x0 < -2 || b.x1 > L.W + 2 || b.y0 < -2 || b.y1 + (e.sub ? 14 : 0) > L.H + 2;
    });
    if (bad) clipped++;
  });
  assert.ok(clipped <= 3, clipped + " scenes still clip a box (was 170 before the margin fix)");
});
