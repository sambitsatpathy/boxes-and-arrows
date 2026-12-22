import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY, THEME_KEY, BACKUP_KEY, STATE_VERSION, freshState, normalizeState,
  backfillExams, loadState, saveState, loadTheme, saveTheme, exportState, importState
} from "../storage.js";
import {
  diagramLayout, entityBox, boundaryPoint, linkGeometry, diagramSVG, styleAttrs
} from "../diagram.js";
import {esc} from "../util.js";

function fakeStorage(initial) {
  const data = new Map(Object.entries(initial || {}));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    dump: () => Object.fromEntries(data)
  };
}

test("storage keys and defaults are stable", () => {
  assert.equal(STORAGE_KEY, "boxes-and-arrows-v3");
  assert.equal(THEME_KEY, "boxes-and-arrows-theme");
  assert.equal(STATE_VERSION, 3);
  assert.deepEqual(freshState(), { v: 3, done: {}, last: null, xp: 0, hearts: 5,
    streak: 0, lastDay: null, quiz: {}, exams: {}, srs: {}, studio: {},
    canvas: { designs: [], lastId: null },
    napkin: { inputs: { dau: 10000000, writesPerUser: 1, readsPerWrite: 10,
      recordKB: 1, retentionYears: 5, replication: 3, peakFactor: 3,
      hotSharePct: 20 }, preset: "custom" },
    saved: { bookmarks: {}, notes: {} } });
});

test("normalizeState repairs malformed fields without dropping valid progress", () => {
  const state = normalizeState({
    done: { a: true, b: 1, bad: "nope" },
    quiz: { "lesson#0": { picked: 2, ok: true }, broken: { picked: "x", ok: true } },
    exams: { u1: { passed: true, correct: 3, total: 3 } },
    last: "a", xp: 40, hearts: 9, streak: -2, lastDay: "2026-11-29", junk: 1
  });
  assert.equal(state.done.a, true);
  assert.equal(state.bad, undefined);
  assert.deepEqual(state.quiz["lesson#0"], { picked: 2, ok: true });
  assert.equal(state.broken, undefined);
  assert.equal(state.exams.u1.passed, true);
  assert.equal(state.hearts, 5);
  assert.equal(state.streak, 0);
  assert.equal(state.junk, undefined);
});

test("loadState backs up raw bytes before validation or boot save", () => {
  const raw = '{"done":{"a":true},"exams":'; // truncated JSON
  const s = fakeStorage({ [STORAGE_KEY]: raw });
  const state = loadState(s, []);
  assert.equal(s.dump()[BACKUP_KEY], raw, "corrupt value must survive in backup");
  assert.deepEqual(state.done, {});
  saveState(s, state);
  assert.equal(s.dump()[BACKUP_KEY], raw, "boot save must not clobber the backup");
  assert.equal(JSON.parse(s.getItem(STORAGE_KEY)).v, STATE_VERSION);
});

test("future versions are not silently downgraded", () => {
  const raw = JSON.stringify({ v: 99, done: { a: true } });
  const s = fakeStorage({ [STORAGE_KEY]: raw });
  assert.deepEqual(loadState(s, []).done, {});
  assert.equal(s.getItem(BACKUP_KEY), raw);
});

test("exams backfill keeps migrated units and never overrides a recorded attempt", () => {
  const units = [{ id: "u1", lessons: [{ id: "a" }, { id: "b" }] },
    { id: "u2", lessons: [{ id: "c" }] }];
  const state = backfillExams({ done: { a: true, b: true, c: true },
    exams: { u2: { passed: false, correct: 0, total: 4 } } }, units);
  assert.deepEqual(state.exams.u1, { passed: true, migrated: true });
  assert.equal(state.exams.u2.passed, false);
  assert.equal(state.exams.u2.migrated, undefined);
});

test("export/import round-trip preserves exam qk namespacing and theme", () => {
  const units = [{ id: "u3", lessons: [{ id: "lesson" }] }];
  const s = fakeStorage();
  saveState(s, { ...freshState(),
    quiz: { "__exam__u3::lesson#0": { picked: 1, ok: true }, "lesson#0": { picked: 0, ok: true } },
    exams: { u3: { passed: true, correct: 1, total: 1 } } });
  saveTheme(s, "dark");
  const text = exportState(s, units);
  assert.equal(JSON.parse(text).theme, "dark");
  const fresh = fakeStorage();
  const result = importState(fresh, text, units);
  assert.equal(result.ok, true);
  assert.deepEqual(result.state.quiz["__exam__u3::lesson#0"], { picked: 1, ok: true });
  assert.equal(result.state.exams.u3.passed, true);
  assert.equal(loadTheme(fresh), "dark");
  assert.equal(loadState(fresh, units).quiz["lesson#0"].ok, true);
});

test("import rejects junk, foreign payloads and future versions", () => {
  const s = fakeStorage();
  assert.equal(importState(s, "{oops", []).ok, false);
  assert.equal(importState(s, JSON.stringify({ app: "else", state: {} }), []).ok, false);
  assert.equal(importState(s, JSON.stringify({ app: "boxes-and-arrows", version: 99,
    state: freshState() }), []).ok, false);
  assert.equal(loadState(s, []).xp, 0);
});

const scene = {
  entities: [
    { k: "a", type: "block", x: 0, y: 0, label: "A" },
    { k: "b", type: "crowd", x: 100, y: 0, label: "B", x0: 80, x1: 120, y0: -20, y1: 20 },
    { k: "z", type: "zone", x0: -10, x1: 10, y0: -10, y1: 10, label: "zone" },
    { k: "p", type: "panel", x: 0, y: 60, title: "Note", lines: ["one", "two"] }
  ],
  links: [
    { from: "a", to: "b", pts: ["a", [50, "a"], "b"], style: "dashed", label: "req", heads: "both" },
    { from: "b", to: "z", style: "off" },
    { from: "a", to: "missing" }
  ]
};

test("diagram layout computes box sizes in SVG space after auto-scale", () => {
  const L = diagramLayout(scene);
  assert.equal(L.W, 360);
  assert.ok(L.boxW >= 46 && L.boxW <= 126);
  assert.ok(L.boxH >= 30 && L.boxH <= 48);
  assert.deepEqual(entityBox(L.byK.b, L).x0,
    L.X(100) - Math.max(L.boxW, 110) / 2);
  assert.deepEqual(entityBox(L.byK.p, L).h, 20 + 15 + 2 * 12 + 8);
  assert.deepEqual(entityBox(L.byK.z, L).x0, L.X(-10));
});

test("legacy geometry uses centres; authored geometry trims to boundaries and honours pts/style", () => {
  const L = diagramLayout(scene);
  const legacy = linkGeometry(L, scene.links[0]);
  assert.equal(legacy.authored, false);
  assert.equal(legacy.x1, L.X(0));
  assert.equal(legacy.x2, L.X(100));
  const g = linkGeometry(L, scene.links[0], { authored: true });
  assert.equal(g.valid, true);
  assert.equal(g.style, "dashed");
  assert.ok(Math.abs(g.x1 - entityBox(L.byK.a, L).x1) < 1e-9);
  assert.ok(Math.abs(g.x2 - entityBox(L.byK.b, L).x0) < 1e-9);
  assert.equal(g.points.length, 3, "start + one authored waypoint + end");
  assert.match(styleAttrs(g.style), /stroke-dasharray/);
});

test("dangling refs are invalid (renderer skips them loudly), not guessed", () => {
  const L = diagramLayout(scene);
  const g = linkGeometry(L, scene.links[2], { authored: true });
  assert.equal(g.valid, false);
  assert.equal(g.reason, "dangling");
  const svg = diagramSVG(scene); // default warns once for the dangling link
  assert.match(svg, /<line/);
  assert.doesNotMatch(svg, /<polyline/);
  assert.match(diagramSVG(scene, { authored: true, warn: false }), /<polyline/);
});

test("escaping protects rendered HTML strings", () => {
  assert.equal(esc('<a href="x">&'), "&lt;a href=&quot;x&quot;&gt;&amp;");
});
