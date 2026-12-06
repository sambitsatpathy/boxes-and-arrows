import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {diagramLayout, diagramSVG} from "../diagram.js";
import {cleanStudio} from "../storage.js";
import * as St from "../studio.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-studio.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const briefs = globalThis.STUDIO_BRIEFS, lessons = globalThis.COURSE_LESSONS;

test("parseNum reads plain, comma and suffixed numbers", () => {
  assert.equal(St.parseNum("12,000"), 12000);
  assert.equal(St.parseNum(" 12k "), 12000);
  assert.equal(St.parseNum("1.5m"), 1.5e6);
  assert.ok(Number.isNaN(St.parseNum("abc")));
  assert.ok(Number.isNaN(St.parseNum("")));
  assert.ok(Number.isNaN(St.parseNum("-5")));
});

test("numbers hit within a factor of three, both ways", () => {
  assert.ok(St.numberHit(12000, 4000)); assert.ok(St.numberHit(12000, 36000));
  assert.ok(!St.numberHit(12000, 3999)); assert.ok(!St.numberHit(12000, 36001));
  assert.ok(!St.numberHit(12000, 0)); assert.ok(!St.numberHit(12000, NaN));
});

test("toggleRank caps at three and toggles off", () => {
  let r = []; ["a", "b", "c", "d"].forEach((x) => { r = St.toggleRank(r, x); });
  assert.deepEqual(r, ["a", "b", "c"]);
  assert.deepEqual(St.toggleRank(r, "b"), ["a", "c"]);
});

test("boxes: removing a node drops its arrows; arrows toggle as unordered pairs", () => {
  let b = {nodes: [], links: []};
  b = St.toggleNode(b, "app"); b = St.toggleNode(b, "cache");
  b = St.toggleLink(b, "app", "cache"); assert.equal(b.links.length, 1);
  b = St.toggleLink(b, "cache", "app"); assert.equal(b.links.length, 0);
  b = St.toggleLink(b, "app", "cache");
  b = St.toggleNode(b, "cache"); assert.deepEqual(b, {nodes: ["app"], links: []});
  assert.equal(St.toggleLink(b, "app", "ghost").links.length, 0);
});

test("brief data: structure, references and reference scene", () => {
  assert.ok(briefs.length >= 1);
  const ids = new Set();
  briefs.forEach((b) => {
    assert.ok(!ids.has(b.id)); ids.add(b.id);
    const L = lessons[b.after];
    assert.ok(L, b.id + " points at a real lesson");
    const hit = L.steps.filter((st) => st.title === b.sceneTitle && st.scene);
    assert.equal(hit.length, 1, b.id + " sceneTitle matches exactly one step");
    const scene = hit[0].scene;
    assert.ok(scene && scene.entities.length, b.id + " reference scene exists");
    const rq = b.stages.requirements;
    assert.equal(rq.ref.length, St.RANK_N);
    rq.ref.forEach((r) => assert.ok(rq.options.some((o) => o.id === r)));
    rq.options.forEach((o) => assert.ok(rq.notes[o.id], "note for " + o.id));
    b.stages.numbers.fields.forEach((f) => assert.ok(f.ref > 0 && f.work));
    const bx = b.stages.boxes, pids = bx.palette.map((p) => p.id);
    assert.equal(new Set(pids).size, pids.length);
    bx.palette.forEach((p) => assert.ok(["need", "ok", "skip"].includes(p.role) && p.note && p.ent));
    bx.links.forEach((l) => l.forEach((x) => assert.ok(pids.includes(x))));
    assert.ok(bx.links.every((l) => l.every((x) => bx.palette.find((p) => p.id === x).role === "need")));
    ["bottleneck", "tradeoffs", "failure"].forEach((s) => {
      const st = b.stages[s];
      assert.equal(st.choices.length, 4);
      assert.equal(st.choices.filter((c) => c.ok).length, 1);
      st.choices.forEach((c) => assert.ok(c.why));
    });
    assert.ok(b.decisions.length >= 3 && b.reflect.length >= 2);
  });
});

test("brief data: the correct choice is not usually the longest", () => {
  let longest = 0, total = 0;
  briefs.forEach((b) => ["bottleneck", "tradeoffs", "failure"].forEach((s) => {
    const cs = b.stages[s].choices, max = Math.max(...cs.map((c) => c.t.length));
    total++; if (cs.find((c) => c.ok).t.length === max) longest++;
  }));
  assert.ok(longest / total <= 0.5, longest + " of " + total);
});

test("a perfect run scores full marks and the learner scene renders every part", () => {
  briefs.forEach((b) => {
    const s = b.stages, run = St.emptyRun();
    run.a.requirements = s.requirements.ref.slice();
    run.a.numbers = Object.fromEntries(s.numbers.fields.map((f) => [f.id, f.ref]));
    run.a.boxes = {nodes: s.boxes.palette.filter((p) => p.role === "need").map((p) => p.id), links: s.boxes.links.map((l) => l.slice())};
    ["bottleneck", "tradeoffs", "failure"].forEach((k) => { run.a[k] = s[k].choices.findIndex((c) => c.ok); });
    const sum = St.runSummary(b, run);
    assert.equal(sum.got, sum.of);
    const all = {nodes: s.boxes.palette.map((p) => p.id), links: s.boxes.links.map((l) => l.slice())};
    const scene = St.buildScene(b, all);
    const lay = diagramLayout(scene);
    assert.equal(lay.ents.length, all.nodes.length + 1);
    assert.ok(diagramSVG(scene, {step: 901, warn: false}).includes("<svg"));
    const empty = St.runSummary(b, St.emptyRun());
    assert.equal(empty.got, 0);
  });
});

test("scoreBoxes names missing, extra and fine parts", () => {
  const b = briefs[0], bx = b.stages.boxes;
  const r = St.scoreBoxes(bx, {nodes: ["app", "sql", "lb"], links: [["app", "sql"]]});
  assert.equal(r.boxesHit, 1); assert.equal(r.missingBoxes.length, bx.palette.filter((p) => p.role === "need").length - 1);
  assert.equal(r.extras.length, 2); assert.equal(r.extraLinks.length, 1); assert.equal(r.linksHit, 0);
});

test("cleanStudio keeps valid runs and drops junk", () => {
  assert.deepEqual(cleanStudio(null), {}); assert.deepEqual(cleanStudio("x"), {});
  const good = {stage: 2, a: {requirements: ["latency"], numbers: {writes: 40}, boxes: {nodes: ["app"], links: []}, bottleneck: 1}, c: {requirements: true}, reflect: [true, false], done: true};
  const out = cleanStudio({"url-shortener": good, "BAD ID!": good, x: 5});
  assert.deepEqual(Object.keys(out), ["url-shortener"]);
  assert.equal(out["url-shortener"].stage, 2); assert.equal(out["url-shortener"].done, true);
  assert.equal(out["url-shortener"].a.bottleneck, 1);
  const bad = cleanStudio({a: {stage: 99, a: {numbers: {w: -1, x: "q", y: 5}, bottleneck: 99}, c: {}, reflect: "no"}});
  assert.equal(bad.a.stage, 6); assert.deepEqual(bad.a.a.numbers, {y: 5}); assert.equal(bad.a.a.bottleneck, undefined);
});

test("brief data: palette parts do not sit on top of each other or the crowd", () => {
  briefs.forEach((b) => {
    const ps = b.stages.boxes.palette;
    ps.forEach((p, i) => ps.slice(i + 1).forEach((q) => {
      assert.ok(Math.abs(p.ent.x - q.ent.x) >= 5 || Math.abs(p.ent.y - q.ent.y) >= 5, b.id + ": " + p.id + " overlaps " + q.id);
    }));
    ps.forEach((p) => assert.ok(p.ent.y >= -11 || p.ent.type === "crowd", b.id + ": " + p.id + " too close to the crowd"));
    assert.ok(b.stages.boxes.crowd && b.stages.boxes.entry && ps.some((p) => p.id === b.stages.boxes.entry));
  });
});

test("every brief unlocks on a different lesson and ships the planned set", () => {
  assert.deepEqual(briefs.map((b) => b.id), ["url-shortener", "news-feed", "chat", "rate-limiter"]);
  assert.equal(new Set(briefs.map((b) => b.after)).size, briefs.length);
});

/* ---------- R8c: blank brief and export ---------- */
import {exportState, importState, loadState, saveState, STORAGE_KEY} from "../storage.js";
const blank = globalThis.STUDIO_BLANK;

test("blank brief: six generic stages, unlock unit exists, no scoring data", () => {
  assert.ok(blank && blank.blank);
  assert.ok(globalThis.COURSE_UNITS.some((u) => u.id === blank.afterUnit));
  St.STAGES.slice(0, 6).forEach((id) => {
    const st = blank.stages[id];
    assert.ok(st && st.title && st.prompt && st.items.length >= 3 && st.items.length <= 8, id);
  });
  assert.ok(blank.reflect.length >= 2);
});

test("blank summary counts ticks; cleanNote tidies and caps the one-liner", () => {
  const run = St.emptyRun(); run.checks = {requirements: [true, true, false, false], failure: [true]};
  assert.deepEqual(St.blankSummary(blank, run), {got: 3, of: 24});
  assert.equal(St.cleanNote("  a   photo \n app "), "a photo app");
  assert.equal(St.cleanNote("x".repeat(500)).length, St.NOTE_MAX);
  assert.equal(St.cleanNote(null), "");
});

test("cleanStudio keeps blank checks as bounded booleans", () => {
  const out = cleanStudio({blank: {stage: 3, checks: {requirements: [true, "y", false, true, true, true, true, true, true, true], junk: [true]}, done: false}});
  assert.deepEqual(out.blank.checks.requirements, [true, false, false, true, true, true, true, true]);
  assert.equal(out.blank.checks.junk, undefined);
});

function mem(init) { const m = Object.assign({}, init || {}); return {getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, _m: m}; }
test("export carries studio progress and never the one-liner; import restores it", () => {
  const units = globalThis.COURSE_UNITS, s = mem();
  s.setItem(St.NOTE_KEY, "my secret one-liner about a photo app");
  const state = loadState(s, units, "2026-12-06");
  state.studio = {"news-feed": Object.assign(St.emptyRun(), {stage: 4, done: true}), blank: Object.assign(St.emptyRun(), {checks: {boxes: [true, false, true, false]}})};
  saveState(s, state);
  const text = exportState(s, units);
  assert.ok(!text.includes("secret one-liner"));
  const t = mem();
  const r = importState(t, text, units, "2026-12-06");
  assert.ok(r.ok);
  assert.equal(r.state.studio["news-feed"].done, true);
  assert.deepEqual(r.state.studio.blank.checks.boxes, [true, false, true, false]);
  assert.equal(t.getItem(St.NOTE_KEY), null);
});
