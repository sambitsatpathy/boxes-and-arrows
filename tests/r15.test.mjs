import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {parseRoute, buildRoute, resolveRoute, routeTitle,
  slugifyTerm, termBySlug} from "../router.js";
import {GLOSSARY} from "../glossary.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-studio.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const UNITS = COURSE_UNITS, LESSONS = COURSE_LESSONS;
const BRIEFS = STUDIO_BRIEFS.concat([STUDIO_BLANK]);

/* Fresh learner: only unit 0 unlocked, no briefs open. */
function ctx(unlockedUpTo = 0, briefsOpen = false) {
  return {
    units: UNITS,
    unitUnlocked: (ui) => ui <= unlockedUpTo,
    lessonTitle: (id) => (LESSONS[id] ? LESSONS[id].title : null),
    glossary: GLOSSARY,
    briefs: BRIEFS.map((b) => ({
      id: b.id, title: b.title, unlocked: briefsOpen,
      lockNotice: "“" + b.title + "” is locked for now."
    }))
  };
}

test("parse/build round-trips every route shape", () => {
  const cases = [
    [{name: "home"}, "#/"],
    [{name: "lesson", id: "dns"}, "#/lesson/dns"],
    [{name: "unit", id: "distributed-data"}, "#/unit/distributed-data"],
    [{name: "exam", id: "foundations"}, "#/exam/foundations"],
    [{name: "glossary", slug: "percentile-p99"}, "#/glossary/percentile-p99"],
    [{name: "glossary"}, "#/glossary"],
    [{name: "search", query: "cache stampede"}, "#/search/cache%20stampede"],
    [{name: "search", query: ""}, "#/search"],
    [{name: "studio"}, "#/studio"],
    [{name: "studio", id: "url-shortener"}, "#/studio/url-shortener"],
    [{name: "review"}, "#/review"]
  ];
  for (const [route, hash] of cases) {
    assert.equal(buildRoute(route), hash, "build " + JSON.stringify(route));
    assert.deepEqual(parseRoute(hash), route, "parse " + hash);
  }
  /* Empty spellings and trailing slashes normalise to home / the route. */
  assert.deepEqual(parseRoute(""), {name: "home"});
  assert.deepEqual(parseRoute("#"), {name: "home"});
  assert.deepEqual(parseRoute("#/lesson/dns/"), {name: "lesson", id: "dns"});
  /* ?q= inside the hash is accepted for search. */
  assert.deepEqual(parseRoute("#/search?q=cache+stampede"),
    {name: "search", query: "cache stampede"});
  /* Every real lesson/unit/brief id round-trips. */
  for (const u of UNITS) {
    assert.deepEqual(parseRoute(buildRoute({name: "unit", id: u.id})),
      {name: "unit", id: u.id});
    for (const l of u.lessons) {
      assert.deepEqual(parseRoute(buildRoute({name: "lesson", id: l.id})),
        {name: "lesson", id: l.id});
    }
  }
  for (const b of BRIEFS) {
    assert.deepEqual(parseRoute(buildRoute({name: "studio", id: b.id})),
      {name: "studio", id: b.id});
  }
});

test("unknown and malformed hashes never crash and resolve home", () => {
  const bad = ["#/nope", "#/lesson", "#/lesson/", "#/lesson/a/b", "#/unit",
    "#/glossary/no-such-term", "#/studio/nope", "#/review/extra",
    "#lesson/dns", "#/lesson/%E0%A4%A", "#//", "#/LESSON/dns", "garbage",
    null, undefined, 42];
  for (const h of bad) {
    const route = parseRoute(h);
    const action = resolveRoute(route, ctx(17, true));
    assert.ok(["unknown", "home"].includes(action.type),
      JSON.stringify(h) + " -> " + action.type);
  }
  assert.equal(resolveRoute(parseRoute("#/lesson/no-such-lesson"), ctx()).type, "unknown");
  assert.equal(resolveRoute(parseRoute("#/unit/nope"), ctx()).type, "unknown");
  assert.equal(buildRoute({name: "unknown"}), "#/", "unknown normalises to #/");
  assert.equal(buildRoute(null), "#/");
});

test("locked lesson/unit/exam/brief never resolve to content", () => {
  const fresh = ctx(0, false);
  /* dns is unit 1 (Networking): locked for a fresh learner. */
  const lesson = resolveRoute(parseRoute("#/lesson/dns"), fresh);
  assert.equal(lesson.type, "locked");
  assert.equal(lesson.ui, 1);
  assert.match(lesson.notice, /How DNS|DNS/, "names the lesson: " + lesson.notice);
  assert.match(lesson.notice, /Foundations section exam/, "names what unlocks it");
  assert.match(lesson.notice, /Networking & the Edge/, "names its unit");

  const unit = resolveRoute(parseRoute("#/unit/scaling"), fresh);
  assert.equal(unit.type, "locked");
  assert.equal(unit.ui, 2);
  assert.match(unit.notice, /Scaling/);
  assert.match(unit.notice, /Networking & the Edge section exam/);

  const exam = resolveRoute(parseRoute("#/exam/scaling"), fresh);
  assert.equal(exam.type, "locked", "exam deep link cannot test out by URL");

  const brief = resolveRoute(parseRoute("#/studio/url-shortener"), fresh);
  assert.equal(brief.type, "locked");
  assert.equal(brief.studio, true);

  /* Unlocked content resolves normally. */
  assert.deepEqual(resolveRoute(parseRoute("#/lesson/request-lifecycle"), fresh).type, "lesson");
  assert.equal(resolveRoute(parseRoute("#/unit/foundations"), fresh).type, "unit");
  assert.equal(resolveRoute(parseRoute("#/exam/foundations"), fresh).type, "exam");
  const open = ctx(17, true);
  assert.equal(resolveRoute(parseRoute("#/lesson/dns"), open).type, "lesson");
  assert.equal(resolveRoute(parseRoute("#/studio/url-shortener"), open).type, "brief");
  assert.equal(resolveRoute(parseRoute("#/studio"), fresh).type, "studio",
    "studio section is always openable");
  assert.equal(resolveRoute(parseRoute("#/review"), fresh).type, "review");
  assert.equal(resolveRoute(parseRoute("#/search/cache"), fresh).type, "search");
});

test("glossary slugs are stable, unique and resolvable", () => {
  assert.equal(slugifyTerm("Percentile (p99)"), "percentile-p99");
  assert.equal(slugifyTerm("Publish/subscribe"), "publish-subscribe");
  assert.equal(slugifyTerm("CI/CD"), "ci-cd");
  assert.equal(slugifyTerm("Relational database (SQL)"), "relational-database-sql");
  assert.equal(slugifyTerm("  Cache  stampede "), "cache-stampede");
  const slugs = GLOSSARY.map((g) => slugifyTerm(g.t));
  assert.equal(new Set(slugs).size, slugs.length, "no slug collisions");
  for (const g of GLOSSARY) {
    assert.equal(termBySlug(slugifyTerm(g.t), GLOSSARY), g, g.t);
    const action = resolveRoute(parseRoute(buildRoute(
      {name: "glossary", slug: slugifyTerm(g.t)})), ctx());
    assert.equal(action.type, "glossary");
    assert.equal(action.term, g);
  }
  assert.equal(termBySlug("nope", GLOSSARY), null);
  assert.equal(resolveRoute(parseRoute("#/glossary"), ctx()).term, null);
});

test("route titles name the view", () => {
  assert.match(routeTitle(resolveRoute(parseRoute("#/lesson/request-lifecycle"), ctx())),
    /Boxes & Arrows$/);
  assert.match(routeTitle({type: "glossary", term: {t: "DNS"}}), /^DNS · Glossary/);
  assert.match(routeTitle({type: "search", query: "cache"}), /^Search: cache/);
  assert.equal(routeTitle({type: "home"}), "Boxes & Arrows — System Design");
  assert.equal(routeTitle(null), "Boxes & Arrows — System Design");
  /* Locked landings keep the destination's name in the title. */
  const locked = resolveRoute(parseRoute("#/lesson/dns"), ctx(0, false));
  assert.match(routeTitle(locked), /\(locked\) · Boxes & Arrows$/);
  assert.match(routeTitle(locked), /DNS/);
  const lockedBrief = resolveRoute(parseRoute("#/studio/url-shortener"), ctx(0, false));
  assert.match(routeTitle(lockedBrief), /\(locked\) · Boxes & Arrows$/);
});

test("route notices land in view, not off-screen above the scroll", () => {
  /* Locked: notice renders adjacent to the scrolled-to section and the
     scroll lands on the notice, so explanation + section share screen. */
  const home = read("render/home.js");
  assert.match(home, /noticeAtTarget/, "notice moves to the scroll target");
  assert.match(home, /opt\.scrollUnit===ui\)h\+=noticeBar\(true\)/,
    "notice directly above the locked unit");
  assert.match(home, /opt\.scrollStudio\)h\+=noticeBar\(true\)/,
    "notice directly above the studio section");
  assert.match(home, /querySelector\("\.route-notice"\)/,
    "scroll lands on the notice");
  const chrome = read("render/chrome.js");
  assert.match(chrome, /noticeBar\(inline\)/, "inline notice variant");
  assert.match(chrome, /route-notice/, "inline notice is marked");
  const css = read("styles.css");
  assert.match(css, /\.route-notice\{scroll-margin-top:calc\(var\(--top-h/,
    "notice clears the sticky top bar");
  /* Unknown: lands at the top where its notice lives, not the resume row;
     locked keeps its hash so the link still names the destination. */
  const app = read("app.js");
  const unknown = app.slice(app.indexOf('case "unknown":'),
    app.indexOf("default:"));
  assert.ok(!unknown.includes("resume:true"),
    "unknown route does not scroll to the resume row");
  const lockedCase = app.slice(app.indexOf('case "locked":'),
    app.indexOf('case "unknown":'));
  assert.ok(!lockedCase.includes("syncRoute("),
    "locked landing keeps the original hash");
});

test("app wiring: hashchange, push/replace, copy link, versioned assets", () => {
  const app = read("app.js");
  assert.match(app, /addEventListener\("hashchange"/, "Back/Forward applies routes");
  assert.match(app, /history\.pushState/, "in-app navigation pushes");
  assert.match(app, /history\.replaceState/, "typing/unknown replaces");
  assert.match(app, /applyRouteFromHash\(true\)/, "cold load boots from the hash");
  assert.match(app, /document\.title=routeTitle\(action\)/, "titles follow routes");
  const lesson = read("render/lesson.js");
  assert.match(lesson, /data-act="copylink" data-route="/, "lesson copy-link chip");
  assert.match(lesson, /termpop-copy/, "glossary sheet copy link");
  const find = read("render/find.js");
  assert.match(find, /st-term-target/, "glossary deep link highlights the term");
  const util = read("util.js");
  assert.match(util, /navigator\.clipboard\.writeText/, "clipboard first");
  assert.match(util, /className = "toast"/, "URL toast fallback");
  for (const f of ["app/layout.tsx", "app/AppModule.tsx", "index.html"]) {
    assert.ok(read(f).includes("r11-house-style"), f + " version bumped");
    assert.ok(!read(f).includes("r15-deep-links"), f + " old version gone");
  }
  /* public/ mirrors stay byte-identical, router included. */
  for (const f of ["router.js", "app.js", "interactions.js", "state.js", "util.js",
    "render/home.js", "render/chrome.js", "render/lesson.js", "render/find.js", "styles.css"]) {
    assert.equal(read("public/" + f), read(f), "public/" + f + " in sync");
  }
});
