import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NOTE_MAX, MAX_BOOKMARKS, emptySaved, cleanSavedState,
  isBookmarked, noteFor, toggleBookmark, removeBookmark, setNote,
  clearNote, savedCounts, savedEntries, searchNotes, filterEntries,
  noteExcerpt, editedLabel } from "../saved.js";
import { parseRoute, buildRoute, resolveRoute, routeTitle } from "../router.js";
import { searchResultLabel } from "../glossary.js";
import { normalizeState, freshState, exportState, importState } from "../storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const UNITS = [
  { id: "foundations", lessons: [{ id: "dns" }, { id: "http" }] },
  { id: "scaling", lessons: [{ id: "caching" }] }
];

test("bookmarks: toggle, remove, cap refuses rather than evicting", () => {
  const s = emptySaved();
  assert.equal(isBookmarked(s, "dns"), false);
  assert.equal(toggleBookmark(s, "dns", 1000), true);
  assert.equal(isBookmarked(s, "dns"), true);
  assert.equal(s.bookmarks.dns, 1000);
  assert.equal(toggleBookmark(s, "dns", 2000), false);
  assert.equal(isBookmarked(s, "dns"), false);
  toggleBookmark(s, "http", 3000);
  assert.equal(removeBookmark(s, "http"), true);
  assert.equal(removeBookmark(s, "http"), false);
  assert.equal(toggleBookmark(s, "Not A Lesson!", 1), false, "bad ids refused");
  const full = emptySaved();
  for (let i = 0; i < MAX_BOOKMARKS; i++) full.bookmarks["lesson-" + i] = i + 1;
  assert.equal(toggleBookmark(full, "one-more", 5), false, "cap refuses new");
  assert.equal(Object.keys(full.bookmarks).length, MAX_BOOKMARKS);
});

test("notes: set, cap, blank clears, edited label", () => {
  const s = emptySaved();
  const n = setNote(s, "dns", "  TTL is the cache knob.\nSecond line.  ", 5000);
  assert.equal(n.text, "TTL is the cache knob.\nSecond line.");
  assert.equal(n.updated, 5000);
  assert.equal(noteFor(s, "dns").text, n.text);
  const long = setNote(s, "http", "x".repeat(NOTE_MAX + 500), 6000);
  assert.equal(long.text.length, NOTE_MAX, "note capped");
  assert.equal(setNote(s, "dns", "   ", 7000), null, "blank clears");
  assert.equal(noteFor(s, "dns"), null);
  setNote(s, "dns", "again", 8000);
  assert.equal(clearNote(s, "dns"), true);
  assert.equal(clearNote(s, "dns"), false);
  const now = new Date(2026, 11, 22, 12).getTime();
  assert.equal(editedLabel(now, now), "Edited today");
  assert.equal(editedLabel(now - 86400000, now), "Edited yesterday");
  assert.equal(editedLabel(new Date(2026, 11, 3).getTime(), now), "Edited 3 Dec");
  assert.equal(editedLabel(new Date(2025, 0, 9).getTime(), now), "Edited 9 Jan 2025");
  assert.equal(editedLabel(0, now), "");
});

test("entries: merged, newest activity first, counts, excerpt", () => {
  const s = emptySaved();
  toggleBookmark(s, "dns", 1000);
  setNote(s, "http", "status codes", 3000);
  toggleBookmark(s, "caching", 2000);
  setNote(s, "caching", "hot keys", 4000);
  const entries = savedEntries(s);
  assert.deepEqual(entries.map((e) => e.id), ["caching", "http", "dns"]);
  assert.equal(entries[0].bookmarked, true);
  assert.equal(entries[0].note.text, "hot keys");
  assert.equal(entries[1].bookmarked, false);
  assert.deepEqual(savedCounts(s), { bookmarks: 2, notes: 2 });
  assert.equal(noteExcerpt("a  b\n c"), "a b c");
  assert.ok(noteExcerpt("x".repeat(300)).length <= 180);
  assert.ok(noteExcerpt("x".repeat(300)).endsWith("…"));
});

test("cleaning: unknown lessons dropped, junk repaired, caps held", () => {
  const cleaned = cleanSavedState({
    bookmarks: { dns: 100, "gone-lesson": 200, "Bad Id": 300, http: "soon" },
    notes: {
      dns: { text: "keep me", updated: 400 },
      "gone-lesson": { text: "drop me", updated: 500 },
      http: { text: "   ", updated: 600 },
      caching: { text: 42, updated: 700 }
    }
  }, ["dns", "http", "caching"]);
  assert.deepEqual(Object.keys(cleaned.bookmarks).sort(), ["dns", "http"]);
  assert.equal(cleaned.bookmarks.http, 0, "bad timestamp repaired to 0");
  assert.deepEqual(Object.keys(cleaned.notes), ["dns"]);
  assert.deepEqual(cleanSavedState(null), emptySaved());
  assert.deepEqual(cleanSavedState("junk"), emptySaved());
  /* Without a course list, well-shaped ids survive. */
  const kept = cleanSavedState({ bookmarks: { anything: 1 }, notes: {} }, null);
  assert.deepEqual(Object.keys(kept.bookmarks), ["anything"]);
});

test("search and filter: notes searchable, saved list filterable", () => {
  const s = emptySaved();
  setNote(s, "dns", "TTL and negative caching", 1000);
  setNote(s, "caching", "Cache stampede on hot keys", 2000);
  toggleBookmark(s, "http", 3000);
  assert.deepEqual(searchNotes(s, "cache"), ["caching"],
    "substring token match, newest first");
  assert.deepEqual(searchNotes(s, "ttl caching"), ["dns"], "every word must match");
  assert.deepEqual(searchNotes(s, ""), []);
  assert.deepEqual(searchNotes(s, "absent"), []);
  const titles = { dns: "DNS names", http: "HTTP basics", caching: "Caching" };
  const entries = savedEntries(s);
  assert.deepEqual(
    filterEntries(entries, "http", (id) => titles[id]).map((e) => e.id), ["http"]);
  assert.deepEqual(
    filterEntries(entries, "stampede", (id) => titles[id]).map((e) => e.id),
    ["caching"], "filter searches note text too");
  assert.equal(filterEntries(entries, "", (id) => titles[id]).length, 3);
});

test("storage: saved additive, exported and imported, old exports load", () => {
  const legacy = normalizeState({ v: 3, done: {}, quiz: {}, exams: {} },
    UNITS, "2026-12-22");
  assert.deepEqual(legacy.saved, emptySaved(), "pre-R20 save loads empty");
  assert.deepEqual(freshState().saved, emptySaved());

  const store = new Map();
  const fake = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  const state = freshState();
  state.saved = {
    bookmarks: { dns: 1000, "gone-lesson": 2000 },
    notes: { caching: { text: "hot keys <b>not markup</b>", updated: 3000 } }
  };
  store.set("boxes-and-arrows-v3", JSON.stringify(state));
  const exported = exportState(fake, UNITS);
  assert.match(exported, /hot keys/, "export carries notes");
  assert.deepEqual(JSON.parse(exported).state.saved.bookmarks, { dns: 1000 },
    "exported state drops bookmarks for lessons the course no longer has");

  const store2 = new Map();
  const fake2 = {
    getItem: (k) => (store2.has(k) ? store2.get(k) : null),
    setItem: (k, v) => store2.set(k, String(v))
  };
  const imported = importState(fake2, exported, UNITS, "2026-12-22");
  assert.ok(imported.ok);
  assert.deepEqual(imported.state.saved.bookmarks, { dns: 1000 });
  assert.equal(imported.state.saved.notes.caching.text,
    "hot keys <b>not markup</b>", "note text stored verbatim, escaped at render");

  const oldExport = JSON.stringify({ app: "boxes-and-arrows", version: 3,
    state: { v: 3, done: {}, quiz: {}, exams: {}, studio: {} } });
  const importedOld = importState(fake2, oldExport, UNITS, "2026-12-22");
  assert.ok(importedOld.ok);
  assert.deepEqual(importedOld.state.saved, emptySaved());
});

test("router: saved route parses, builds, resolves unlocked, titles", () => {
  assert.deepEqual(parseRoute("#/saved"), { name: "saved" });
  assert.equal(buildRoute({ name: "saved" }), "#/saved");
  assert.deepEqual(parseRoute("#/saved/extra"),
    { name: "unknown", raw: "#/saved/extra" });
  const ctx = { units: [], unitUnlocked: () => false, glossary: [],
    briefs: [], lessonTitle: () => null };
  assert.deepEqual(resolveRoute({ name: "saved" }, ctx), { type: "saved" });
  assert.match(routeTitle({ type: "saved" }), /Saved/);
});

test("search count covers notes, lessons and glossary, singular/plural", () => {
  assert.equal(searchResultLabel(1, 2, 0), "3 results: 1 note \u00b7 2 lessons");
  assert.equal(searchResultLabel(0, 1, 0), "1 result");
  assert.equal(searchResultLabel(1, 0, 1),
    "2 results: 1 note \u00b7 1 glossary term");
  assert.equal(searchResultLabel(0, 3, 2),
    "5 results: 3 lessons \u00b7 2 glossary terms");
  assert.match(read("render/find.js"),
    /searchResultLabel\(noteIds\.length, lessons\.length, terms\.length\)/);
  assert.match(read("render/home.js"),
    /aria-label=".*bookmark'\+\(savedN\.bookmarks===1/,
    "Saved chip aria-label pluralises bookmark");
  assert.match(read("render/home.js"),
    /note'\+\(savedN\.notes===1/, "Saved chip aria-label pluralises note");
});

test("wiring: lesson toggle and note, home entry, search notes, version", () => {
  assert.match(read("render/lesson.js"), /bookmarkChipHTML\(session\.curId/);
  assert.match(read("render/lesson.js"), /data-saved-note=/);
  assert.match(read("render/lesson.js"), /esc\(text\)/,
    "note text escaped back into the textarea");
  assert.match(read("render/home.js"), /data-act="opensaved"/);
  assert.match(read("render/find.js"), /Your notes/);
  assert.match(read("render/find.js"), /searchNotes\(S\.saved/);
  assert.match(read("render/saved.js"), /esc\(noteExcerpt\(e\.note\.text\)\)/,
    "saved excerpts escaped");
  assert.match(read("saved-run.js"), /window\.confirm/,
    "clearing a note asks first");
  assert.match(read("app.js"), /case "saved":/);
  assert.match(read("interactions.js"), /data-saved-filter/);
  assert.ok(read("app/sprite.ts").includes("i-bookmark"));
  assert.ok(read("index.html").includes('id="i-bookmark"'));
  assert.ok(read("app/layout.tsx").includes('const ASSET_VERSION = "r20-saved-fix"'));
  assert.ok(read("app/AppModule.tsx").includes('"/app.js?v=r20-saved-fix"'));
  assert.ok(read("index.html").includes("styles.css?v=r20-saved-fix"));
  assert.ok(!read("index.html").includes("r19-napkin"));
  assert.ok(!read("index.html").includes('?v=r20-saved"'), "old version gone");
  assert.ok(read("CLAUDE.md").includes("r20-saved-fix"));
  for (const f of ["saved.js", "saved-run.js", "render/saved.js", "router.js",
    "storage.js", "app.js", "interactions.js", "render/home.js",
    "render/lesson.js", "render/find.js", "styles.css"])
    assert.equal(read("public/" + f), read(f), "public/" + f + " in sync");
});
