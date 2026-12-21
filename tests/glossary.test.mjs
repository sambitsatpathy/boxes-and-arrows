import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {GLOSSARY, lookupTerm, searchGlossary, searchLessons, tokens} from "../glossary.js";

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

test("searchLessons: body, callout and changes text is indexed, HTML stripped", () => {
  const fake = {
    bodyonly: { title: "Alpha", summary: "s", goals: [], steps: [
      { title: "Step", short: "S", body: ['The <span class="term">typeahead</span> trie &amp; friends'],
        callout: { kind: "tip", text: "mind the frontier" }, changes: ["+ Walrus cache"] }] },
    headonly: { title: "Beta", summary: "typeahead in summary", goals: [], steps: [] },
    titlehit: { title: "Typeahead basics", summary: "s", goals: [], steps: [] }
  };
  /* Ranking: title > head fields > body-only. */
  assert.deepEqual(searchLessons("typeahead", fake), ["titlehit", "headonly", "bodyonly"]);
  /* Callout and changes lines match too. */
  assert.deepEqual(searchLessons("frontier", fake), ["bodyonly"]);
  assert.deepEqual(searchLessons("walrus", fake), ["bodyonly"]);
  /* Tag/attribute names and entities are not searchable text. */
  assert.deepEqual(searchLessons("span", fake), []);
  assert.deepEqual(searchLessons("class", fake), []);
  assert.deepEqual(searchLessons("amp", fake), []);
  /* All tokens must still match somewhere in the lesson. */
  assert.deepEqual(searchLessons("typeahead walrus", fake), ["bodyonly"]);
  assert.deepEqual(searchLessons("typeahead zzzzqq", fake), []);
  /* Course-map (alt) titles rank with lesson titles. */
  assert.deepEqual(searchLessons("gamma", fake, 12, { bodyonly: "Gamma" }), ["bodyonly"]);
  /* Real course: a system named only in body text finds its lesson. */
  assert.ok(searchLessons("evcache", lessons).includes("netflix-caching"));
});

test("typeahead: glossary entry, aliases and lesson are all findable", () => {
  const entry = GLOSSARY.find((g) => g.t === "Typeahead");
  assert.ok(entry); assert.equal(entry.l, "how-search-engines-work");
  assert.equal(searchGlossary("typeahead")[0], entry);
  assert.ok(searchGlossary("autocomplete").includes(entry));
  assert.equal(lookupTerm("typeahead"), entry);
  assert.equal(lookupTerm("autocomplete"), entry);
  assert.equal(lookupTerm("type-ahead"), entry);
  assert.ok(searchLessons("typeahead", lessons).includes("how-search-engines-work"));
});
