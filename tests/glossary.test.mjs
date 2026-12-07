import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {GLOSSARY, searchGlossary, searchLessons, tokens} from "../glossary.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js", "course-unit13.js", "course-unit14.js",
  "course-unit15.js", "course-unit16.js", "course-unit17.js", "course-unit18.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const lessons = globalThis.COURSE_LESSONS;

test("every glossary entry is complete, unique and points at a real lesson", () => {
  const seen = new Set();
  GLOSSARY.forEach((g) => {
    assert.ok(g.t && g.d && g.d.length <= 140, g.t);
    assert.ok(lessons[g.l], g.t + " -> " + g.l);
    assert.ok(!seen.has(g.t.toLowerCase()), "duplicate " + g.t); seen.add(g.t.toLowerCase());
  });
  assert.ok(GLOSSARY.length >= 60);
});

test("searchGlossary: empty query lists A to Z; name matches rank first", () => {
  const all = searchGlossary("");
  assert.equal(all.length, GLOSSARY.length);
  assert.deepEqual(all.map((g) => g.t), all.map((g) => g.t).sort((a, b) => a.localeCompare(b)));
  const r = searchGlossary("cache");
  assert.ok(r.length >= 2); assert.equal(r[0].t.toLowerCase().indexOf("cache"), 0);
  assert.deepEqual(searchGlossary("zzzzqq"), []);
  assert.ok(searchGlossary("  TTL ").some((g) => g.t === "TTL"));
});

test("searchLessons: words must all match; title hits first; punctuation ignored", () => {
  assert.deepEqual(searchLessons("", lessons), []);
  const r = searchLessons("consistent hashing", lessons);
  assert.equal(r[0], "consistent-hashing");
  assert.ok(searchLessons("sharding!", lessons).includes("sharding"));
  assert.deepEqual(searchLessons("zzzzqq", lessons), []);
  assert.ok(searchLessons("a", lessons, 5).length <= 5);
  assert.deepEqual(tokens("  Hello,  World! "), ["hello", "world"]);
});
