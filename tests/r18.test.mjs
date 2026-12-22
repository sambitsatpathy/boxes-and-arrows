import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTE, TEMPLATES, CHECKLIST, MAX_BOXES, MAX_DESIGNS, SHARE_MAX,
  CANVAS_W, CANVAS_H, BOX_W, BOX_H, nextBoxPos,
  newDesign, addBox, moveBox, renameBox, deleteBox, duplicateBox, addArrow,
  toggleArrowKind, deleteArrow, setDesignText, toggleCheck, cleanDesign,
  cleanCanvasState, mergeCanvasState, encodeShare, decodeShare, outlineText }
  from "../canvas.js";
import { parseRoute, buildRoute, resolveRoute, routeTitle } from "../router.js";
import { normalizeState, freshState, exportState, importState } from "../storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

test("templates apply: title, notes, starter boxes and arrows", () => {
  for (const t of TEMPLATES) {
    const d = newDesign(t.id, "d1", 100);
    assert.equal(d.title, t.title, t.id);
    assert.ok(d.notes.length > 0, t.id + " notes");
    assert.equal(d.boxes.length, t.boxes.length, t.id + " boxes");
    assert.equal(d.arrows.length, t.arrows.length, t.id + " arrows");
    assert.deepEqual(d.checks, []);
    for (const a of d.arrows) {
      assert.ok(d.boxes.some((b) => b.id === a.from), t.id + " arrow from");
      assert.ok(d.boxes.some((b) => b.id === a.to), t.id + " arrow to");
    }
  }
  assert.equal(newDesign("nope", "d2", 0).title, "Untitled design",
    "unknown template falls back to blank");
  assert.equal(PALETTE.length, 12);
  assert.equal(CHECKLIST.length, 6);
});

test("box operations: add, move (clamped), rename, duplicate, delete", () => {
  let d = newDesign("blank", "d1", 0);
  d = addBox(d, "cache", "b1", 1);
  d = addBox(d, "database", "b2", 2);
  assert.equal(d.boxes.length, 2);
  assert.equal(d.boxes[0].label, "Cache");
  assert.notDeepEqual([d.boxes[0].x, d.boxes[0].y], [d.boxes[1].x, d.boxes[1].y],
    "adds cascade instead of stacking");
  d = moveBox(d, "b1", 99999, -50, 3);
  assert.equal(d.boxes[0].x, 720 - 150);
  assert.equal(d.boxes[0].y, 0);
  d = renameBox(d, "b1", "  Hot   cache  ", 4);
  assert.equal(d.boxes[0].label, "Hot cache");
  d = renameBox(d, "b1", "   ", 5);
  assert.equal(d.boxes[0].label, "Hot cache", "blank rename keeps the label");
  d = duplicateBox(d, "b1", "b3", 6);
  assert.equal(d.boxes.length, 3);
  assert.equal(d.boxes[2].label, "Hot cache");
  d = addArrow(d, "b1", "b2", "sync", "a1", 7);
  d = deleteBox(d, "b1", 8);
  assert.equal(d.boxes.length, 2);
  assert.equal(d.arrows.length, 0, "deleting a box removes its arrows");
  assert.equal(addBox(d, "not-a-type", "bx", 9).boxes.length, 2,
    "unknown palette type is a no-op");
  let full = newDesign("blank", "d9", 0);
  for (let i = 0; i < MAX_BOXES + 5; i++) full = addBox(full, "note", "n" + i, i);
  assert.equal(full.boxes.length, MAX_BOXES, "box cap holds");
});

test("added boxes spawn in free slots, never overlapping existing boxes", () => {
  const overlaps = (a, b) =>
    a.x < b.x + BOX_W && a.x + BOX_W > b.x &&
    a.y < b.y + BOX_H && a.y + BOX_H > b.y;
  for (const t of TEMPLATES) {
    let d = newDesign(t.id, "d1", 0);
    for (let i = 0; i < 12; i++) {
      const before = d.boxes.slice();
      d = addBox(d, "worker", "add" + i, i + 1);
      const added = d.boxes[d.boxes.length - 1];
      assert.ok(added.x >= 0 && added.x + BOX_W <= CANVAS_W &&
        added.y >= 0 && added.y + BOX_H <= CANVAS_H,
        t.id + " add " + i + " inside the canvas");
      for (const b of before)
        assert.ok(!overlaps(added, b),
          t.id + " add " + i + " overlaps " + b.label);
    }
  }
  /* A box dragged onto the first grid slot pushes the spawn elsewhere,
     and the scan is deterministic. */
  let d = newDesign("blank", "d2", 0);
  d = addBox(d, "client", "b1", 1);
  assert.deepEqual(nextBoxPos(d), nextBoxPos(d), "deterministic scan");
  const pos = nextBoxPos(d);
  assert.ok(!overlaps({ x: pos.x, y: pos.y }, d.boxes[0]));
  /* Duplicates land beside the original, not on top of it. */
  const dup = duplicateBox(d, "b1", "b2", 2);
  assert.ok(!overlaps(dup.boxes[1], dup.boxes[0]), "duplicate does not overlap");
});

test("arrow operations: add, dedupe, kind toggle, delete", () => {
  let d = newDesign("url-shortener", "d1", 0);
  const n = d.arrows.length;
  d = addArrow(d, "b1", "b1", "sync", "ax", 1);
  assert.equal(d.arrows.length, n, "self arrow refused");
  d = addArrow(d, d.arrows[0].from, d.arrows[0].to, "async", "ay", 2);
  assert.equal(d.arrows.length, n, "duplicate arrow refused");
  d = addArrow(d, "b4", "b1", "async", "a9", 3);
  assert.equal(d.arrows.length, n + 1);
  assert.equal(d.arrows[d.arrows.length - 1].kind, "async");
  d = toggleArrowKind(d, "a9", 4);
  assert.equal(d.arrows[d.arrows.length - 1].kind, "sync");
  d = deleteArrow(d, "a9", 5);
  assert.equal(d.arrows.length, n);
});

test("text and checklist edits are capped and validated", () => {
  let d = newDesign("blank", "d1", 0);
  d = setDesignText(d, "title", "x".repeat(200), 1);
  assert.equal(d.title.length, 80);
  d = setDesignText(d, "notes", "y".repeat(5000), 2);
  assert.equal(d.notes.length, 2000);
  d = toggleCheck(d, "requirements", 3);
  d = toggleCheck(d, "bogus", 4);
  assert.deepEqual(d.checks, ["requirements"]);
  d = toggleCheck(d, "requirements", 5);
  assert.deepEqual(d.checks, []);
});

test("cleanDesign repairs storage and share payloads", () => {
  const d = cleanDesign({
    id: "d1", title: "  T  ", notes: "n",
    boxes: [
      { id: "b1", type: "cache", label: "C", x: -10, y: 9999 },
      { id: "b1", type: "weird", label: "", x: 0, y: 0 },
      "junk"
    ],
    arrows: [
      { id: "a1", from: "b1", to: "ghost", kind: "async" },
      { id: "a2", from: "b1", to: "b1", kind: "sync" }
    ],
    checks: ["api", "nope"]
  }, "fallback");
  assert.equal(d.boxes.length, 2);
  assert.equal(d.boxes[1].type, "note", "unknown type becomes a note");
  assert.equal(d.arrows.length, 0, "dangling and self arrows dropped");
  assert.deepEqual(d.checks, ["api"]);
  assert.equal(cleanDesign(null), null);
  assert.equal(cleanDesign("x"), null);
});

test("share encoding round-trips, including unicode and async arrows", () => {
  let d = newDesign("chat-app", "d1", 42);
  d = renameBox(d, "b1", "Phone 📱 café", 43);
  d = toggleCheck(d, "failure", 44);
  const encoded = encodeShare(d);
  assert.ok(encoded && encoded.length <= SHARE_MAX);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/, "base64url, hash-safe");
  const back = decodeShare(encoded);
  assert.equal(back.title, d.title);
  assert.equal(back.notes, d.notes);
  assert.deepEqual(back.boxes.map((b) => [b.type, b.label, b.x, b.y]),
    d.boxes.map((b) => [b.type, b.label, b.x, b.y]));
  assert.deepEqual(back.arrows.map((a) => a.kind), d.arrows.map((a) => a.kind));
  assert.deepEqual(back.checks, ["failure"]);
});

test("malformed share payloads decode to null, never throw", () => {
  for (const bad of ["", null, undefined, 42, "!!!", "a", "%%%%",
    "x".repeat(SHARE_MAX + 1)]) {
    assert.equal(decodeShare(bad), null, JSON.stringify(bad));
  }
  /* Valid base64url, wrong shape. */
  const junk = Buffer.from(JSON.stringify({ v: 2, b: [] }), "utf8")
    .toString("base64url");
  assert.equal(decodeShare(junk), null);
  const notJson = Buffer.from("hello", "utf8").toString("base64url");
  assert.equal(decodeShare(notJson), null);
});

test("outline text lists boxes, arrows, notes and checks", () => {
  let d = newDesign("url-shortener", "d1", 0);
  d = toggleCheck(d, "estimates", 1);
  const text = outlineText(d);
  assert.match(text, /^URL shortener/);
  assert.match(text, /- Client/);
  assert.match(text, /Client -> API server/);
  assert.match(text, /- \[x\] Estimates/);
  assert.match(text, /- \[ \] Requirements/);
});

test("canvas state cleaning and merge keep caps and newest wins", () => {
  const many = { designs: [], lastId: "ghost" };
  for (let i = 0; i < MAX_DESIGNS + 10; i++)
    many.designs.push(newDesign("blank", "d" + i, i));
  const cleaned = cleanCanvasState(many);
  assert.equal(cleaned.designs.length, MAX_DESIGNS);
  assert.equal(cleaned.lastId, "d0", "stale lastId repaired");
  assert.deepEqual(cleanCanvasState(undefined), { designs: [], lastId: null });
  assert.deepEqual(cleanCanvasState({ designs: "x" }), { designs: [], lastId: null });

  const older = { designs: [Object.assign(newDesign("blank", "d1", 10), { title: "Old" })], lastId: "d1" };
  const newer = { designs: [Object.assign(newDesign("blank", "d1", 20), { title: "New" }),
    newDesign("chat-app", "d2", 20)], lastId: "d2" };
  const merged = mergeCanvasState(older, newer);
  assert.equal(merged.designs.length, 2);
  assert.equal(merged.designs[0].title, "New", "newer updated wins");
  assert.equal(merged.lastId, "d2");
});

test("storage: canvas is additive, exported and imported with progress", () => {
  const legacy = normalizeState({ v: 3, done: {}, quiz: {}, exams: {} }, [], "2026-12-21");
  assert.deepEqual(legacy.canvas, { designs: [], lastId: null },
    "pre-R18 save loads with an empty canvas");
  assert.deepEqual(freshState().canvas, { designs: [], lastId: null });

  const store = new Map();
  const fake = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  const state = freshState();
  state.canvas = { designs: [newDesign("news-feed", "d1", 5)], lastId: "d1" };
  store.set("boxes-and-arrows-v3", JSON.stringify(state));
  const exported = exportState(fake, []);
  assert.match(exported, /News feed/, "export carries canvas designs");
  const store2 = new Map();
  const fake2 = {
    getItem: (k) => (store2.has(k) ? store2.get(k) : null),
    setItem: (k, v) => store2.set(k, String(v))
  };
  const imported = importState(fake2, exported, [], "2026-12-21");
  assert.ok(imported.ok);
  assert.equal(imported.state.canvas.designs.length, 1);
  assert.equal(imported.state.canvas.designs[0].title, "News feed");
  /* An old export without canvas still imports. */
  const oldExport = JSON.stringify({ app: "boxes-and-arrows", version: 3,
    state: { v: 3, done: {}, quiz: {}, exams: {}, studio: {} } });
  const importedOld = importState(fake2, oldExport, [], "2026-12-21");
  assert.ok(importedOld.ok);
  assert.deepEqual(importedOld.state.canvas, { designs: [], lastId: null });
});

test("router: canvas route parses, builds, resolves unlocked, titles", () => {
  assert.deepEqual(parseRoute("#/studio/canvas"), { name: "canvas" });
  assert.equal(buildRoute({ name: "canvas" }), "#/studio/canvas");
  const payload = encodeShare(newDesign("blank", "d1", 0));
  assert.deepEqual(parseRoute("#/studio/canvas/" + payload),
    { name: "canvas", share: payload });
  assert.equal(buildRoute({ name: "canvas", share: payload }),
    "#/studio/canvas/" + payload);
  assert.deepEqual(parseRoute("#/studio/canvas/a/b"), { name: "unknown", raw: "#/studio/canvas/a/b" });
  /* Never locked, even with nothing unlocked and no briefs. */
  const ctx = { units: [], unitUnlocked: () => false, glossary: [], briefs: [],
    lessonTitle: () => null };
  assert.deepEqual(resolveRoute({ name: "canvas" }, ctx),
    { type: "canvas", share: undefined });
  assert.deepEqual(resolveRoute(parseRoute("#/studio/canvas/" + payload), ctx),
    { type: "canvas", share: payload });
  assert.match(routeTitle({ type: "canvas" }), /Free canvas/);
  /* Brief routes still resolve as briefs, not canvas. */
  assert.deepEqual(parseRoute("#/studio/url-shortener"),
    { name: "studio", id: "url-shortener" });
});

test("asset version bumped to r20-saved-fix everywhere", () => {
  assert.ok(read("app/layout.tsx").includes('const ASSET_VERSION = "r20-saved-fix"'));
  assert.ok(read("app/AppModule.tsx").includes('"/app.js?v=r20-saved-fix"'));
  assert.ok(read("index.html").includes("styles.css?v=r20-saved-fix"));
  assert.ok(!read("index.html").includes("r18-canvas-fix"));
  assert.ok(read("CLAUDE.md").includes("r20-saved-fix"));
});

test("canvas polish: wrap, heading focus ring, connect scroll", () => {
  const css = read("styles.css");
  assert.match(css, /\.cv-panel h3\{[^}]*overflow-wrap:anywhere/,
    "selected-box name wraps instead of truncating");
  assert.match(css, /\.cv-hint\{[^}]*overflow-wrap:anywhere/,
    "hint text wraps");
  assert.ok(!/\.cv-designs \.st-chip\{[^}]*ellipsis/.test(css),
    "design chips no longer ellipsise");
  assert.match(css, /\.cv-title:focus[^{]*\{outline:none\}/,
    "programmatically focused heading paints no ring");
  assert.match(css, /\.cv-diagram\{[^}]*scroll-margin-top/,
    "diagram clears sticky bars when scrolled into view");
  assert.match(read("render/canvas.js"), /ltitle cv-title/);
  assert.match(read("canvas-run.js"), /scrollDiagram: true/,
    "connect mode scrolls the diagram into view");
  for (const f of ["canvas.js", "canvas-run.js", "render/canvas.js", "styles.css"])
    assert.equal(read("public/" + f), read(f), "public/" + f + " in sync");
});
