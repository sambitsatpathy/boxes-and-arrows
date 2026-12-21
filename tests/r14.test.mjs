import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {fileURLToPath} from "node:url";
import {panelLine, boldMd} from "../util.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["course.js", "course-judgement.js", "course-enhance.js",
  "course-unit13.js", "course-unit14.js", "course-unit15.js", "course-unit16.js",
  "course-unit17.js", "course-unit18.js", "course-quizzes.js"]) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"), {filename: f});
}
const {mascotSVG, inlineMascot, resultMascot, MASCOT_STATES} = await import("../render/mascot.js");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

/* ---------- Nodo ---------- */
test("mascotSVG renders every state with node graph parts", () => {
  assert.deepEqual(MASCOT_STATES, ["idle", "good", "bad", "think"]);
  for (const s of MASCOT_STATES) {
    const svg = mascotSVG(s);
    assert.match(svg, new RegExp('class="mascot-art nodo nodo-' + s + '"'));
    for (const part of ["nodo-node", "nodo-orbit", "nodo-graph", "nodo-spoke",
      "nodo-spoke-a", "nodo-spoke-b", "nodo-spoke-c", "nodo-spoke-d",
      "nodo-edge", "nodo-arrow",
      "nodo-sat", "nodo-sat-gold", "nodo-sat-teal", "nodo-sat-blue",
      "nodo-sat-sky", "nodo-sat-core", "nodo-cheek", "nodo-face-" + s]) {
      assert.ok(svg.includes(part), s + " missing " + part);
    }
    assert.equal((svg.match(/class="nodo-spoke /g) || []).length, 4,
      s + " has four spoke groups");
    assert.ok(!svg.includes("nodo-arm") && !svg.includes("nodo-hand"),
      s + " has no arm/hand nodes");
    assert.ok(svg.includes('aria-hidden="true"'), s + " decorative");
  }
  assert.match(mascotSVG("nonsense"), /nodo-idle/, "unknown state falls back to idle");
});

test("sub-node spokes pulsate long and short, staggered, reduced-motion safe", () => {
  const css = read("styles.css");
  assert.match(css, /\.nodo-spoke\{transform-box:view-box;transform-origin:50% 51\.4%\}/,
    "spokes scale from Nodo's centre");
  assert.match(css, /@keyframes nodo-pulse\{from\{transform:scale\(\.88\)\}to\{transform:scale\(1\.1\)\}\}/);
  assert.match(css, /\.nodo-idle \.nodo-spoke\{animation:nodo-pulse 1\.8s ease-in-out infinite alternate\}/);
  assert.match(css, /\.nodo-think \.nodo-spoke\{animation:nodo-pulse-think /);
  assert.match(css, /\.nodo-good \.nodo-spoke\{animation:nodo-pulse-good /);
  assert.match(css, /\.nodo-bad \.nodo-spoke\{animation:nodo-pulse-bad 3\.2s /,
    "bad pulsation slows so the slump reads");
  for (const d of ["-.45s", "-.9s", "-1.35s"]) {
    assert.ok(css.includes("animation-delay:" + d), "stagger delay " + d);
  }
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\s*\*,\*::before,\*::after\{animation:none!important/,
    "global reduced-motion kill-switch leaves static mid-length spokes");
  assert.ok(!css.includes(".nodo-arm") && !css.includes(".nodo-hand"),
    "no arm/hand styles remain");
});

test("orbit gently rotates around the upright face, per state", () => {
  const css = read("styles.css");
  assert.match(css, /\.nodo-graph\{transform-box:view-box;transform-origin:50% 51\.4%\}/,
    "graph rotates around Nodo's centre, spokes pulse inside it");
  assert.match(css, /\.nodo-idle \.nodo-graph\{animation:nodo-sway 3\.2s ease-in-out infinite alternate\}/);
  assert.match(css, /@keyframes nodo-sway\{from\{transform:rotate\(-4\.5deg\)\}to\{transform:rotate\(4\.5deg\)\}\}/);
  assert.match(css, /\.nodo-good \.nodo-graph\{animation:nodo-sway-good 1\.6s /,
    "good sway is livelier");
  assert.match(css, /@keyframes nodo-sway-good\{from\{transform:rotate\(-5\.5deg\)\}to\{transform:rotate\(5\.5deg\)\}\}/);
  assert.match(css, /\.nodo-think \.nodo-graph\{transform:rotate\(-7deg\);animation:nodo-sway-think 4\.4s /,
    "think sways slowly around its static tilt, kept under reduced motion");
  assert.match(css, /@keyframes nodo-sway-think\{from\{transform:rotate\(-9deg\)\}to\{transform:rotate\(-5deg\)\}\}/);
  assert.match(css, /\.nodo-bad \.nodo-graph\{transform:rotate\(3deg\);animation:nodo-sway-bad 4s /,
    "bad orbit droops to one side and nearly stops");
  assert.match(css, /@keyframes nodo-sway-bad\{from\{transform:rotate\(2\.6deg\)\}to\{transform:rotate\(3\.4deg\)\}\}/);
});

test("inline and result placements carry the right state", () => {
  assert.match(inlineMascot("idle", "hero-nodo"), /mascot-inline hero-nodo/);
  assert.match(inlineMascot("think", "studio-nodo"), /nodo-think/);
  assert.match(resultMascot("good"), /mascot-inner good result-mascot/);
  assert.match(resultMascot("good"), /nodo-good/);
  assert.match(resultMascot("bad"), /nodo-bad/);
});

test("no stale mascot naming in served sources or docs", () => {
  const served = ["app.js", "styles.css", "index.html", "render/mascot.js",
    "render/home.js", "render/studio.js", "render/find.js", "render/result.js",
    "render/lesson.js", "quiz.js", "interactions.js", "favicon.svg",
    "README.md", "CLAUDE.md", "docs/ROADMAP.md"];
  for (const f of served) {
    const t = read(f);
    assert.ok(!/\bPip\b/.test(t), f + " still names the old packet mascot");
    assert.ok(!/Boxy/.test(t), f + " still names the old box mascot");
    assert.ok(!/bx-/.test(t), f + " still has bx- classes");
    assert.ok(!/pip-/.test(t), f + " still has pip- classes");
    const lower = t.toLowerCase();
    for (const word of ["envelope", "stamp", "barcode"]) {
      assert.ok(!lower.includes(word), f + " still mentions " + word);
    }
  }
});

test("favicon is a Nodo mark and public copy is byte-identical", () => {
  const fav = read("favicon.svg");
  assert.match(fav, /<svg[^>]+viewBox="0 0 120 120"/);
  assert.ok(fav.includes("#e8f3fd"), "pale central node");
  assert.ok(fav.includes("#e9a100"), "gold satellite");
  assert.ok(fav.includes("#0d9488"), "teal satellite");
  assert.equal(read("public/favicon.svg"), fav);
});

test("placements are wired: hero, studio, search empty state", () => {
  assert.match(read("render/home.js"), /inlineMascot\("idle","hero-nodo"\)/);
  assert.match(read("render/home.js"), /inlineMascot\("think","studio-nodo"\)/);
  assert.match(read("render/studio.js"), /inlineMascot\("think", "studio-nodo"\)/);
  assert.match(read("render/find.js"), /inlineMascot\("think", "find-nodo"\)/);
});

/* ---------- R13 follow-up: popover sheet + panel lines ---------- */
test("glossary popover is a body-level bottom sheet clear of the footer", () => {
  const css = read("styles.css");
  const m = css.match(/\.termpop\{([^}]+)\}/);
  assert.ok(m, ".termpop rule exists");
  assert.match(m[1], /position:fixed/);
  assert.match(m[1], /bottom:calc\(92px \+ env\(safe-area-inset-bottom/);
  assert.match(m[1], /max-height:min\(52dvh/);
  assert.match(m[1], /overflow-y:auto/);
  assert.match(read("render/lesson.js"), /document\.body\.appendChild\(pop\)/);
});

test("panelLine renders leading # as a styled question, escape-first", () => {
  assert.equal(panelLine("# Will one server hold?"),
    '<span class="panel-q">Will one server hold?</span>');
  assert.equal(panelLine("# **200M** requests a day?"),
    '<span class="panel-q"><b>200M</b> requests a day?</span>');
  assert.equal(panelLine("PhotoShare: **10M** daily active users"), boldMd("PhotoShare: **10M** daily active users"));
  assert.equal(panelLine("a # b"), "a # b", "only a leading marker counts");
  const out = panelLine('# <img src=x onerror="alert(1)">');
  assert.ok(!out.includes("<img"), "no markup injection");
  assert.ok(out.includes("&lt;img"));
});

test("panel bold is clearly heavier in monospace panels", () => {
  assert.match(read("styles.css"), /\.panelcard b\{[^}]*font-weight:800/);
  assert.match(read("styles.css"), /\.panel-q\{[^}]*font:800 /);
});

/* ---------- stale-stylesheet defence (live black-silhouette bug) ---------- */
test("Nodo carries presentation-attribute fallbacks and intrinsic size", () => {
  for (const s of MASCOT_STATES) {
    const svg = mascotSVG(s);
    // Colours survive with no/stale CSS: no part relies on a class for paint.
    for (const paint of ['fill="#e8f3fd"', 'fill="#e9a100"', 'fill="#0d9488"',
      'fill="#1478d4"', 'fill="#5aaeff"', 'stroke="#0b559c"',
      'fill="#15202b"', 'fill="#ffffff"', 'fill="#ff8a8a"']) {
      assert.ok(svg.includes(paint), s + " missing fallback " + paint);
    }
    assert.match(svg, /width="118" height="118"/, s + " intrinsic dock size");
    // Only the current face/extras show without CSS opacity rules.
    assert.ok(svg.includes('nodo-face-' + s + '" opacity="1"'), s + " face visible");
    for (const other of MASCOT_STATES.filter((x) => x !== s)) {
      assert.ok(svg.includes('nodo-face-' + other + '" opacity="0"'),
        s + " hides " + other + " face without CSS");
    }
  }
  assert.match(inlineMascot("idle", "hero-nodo"), /width="76" height="76"/,
    "hero Nodo cannot blow up over the hero copy if CSS is stale");
  assert.match(inlineMascot("think", "studio-nodo"), /width="54" height="54"/);
  assert.match(inlineMascot("think", "find-nodo"), /width="52" height="52"/);
  assert.match(resultMascot("good"), /width="118" height="118"/);
  assert.match(mascotSVG("bad"), /nodo-sweat[^>]*opacity="1"\/>/,
    "sweat path stays self-closing after the opacity fallback");
});

test("entry assets are versioned and CSS/JS/favicon revalidate", () => {
  const layout = read("app/layout.tsx");
  assert.ok(layout.includes('const ASSET_VERSION = "r11-house-style"'),
    "single asset version constant");
  for (const f of ["app/layout.tsx", "index.html"]) {
    assert.ok(read(f).includes("styles.css?v="), f + " versions stylesheet");
    assert.ok(read(f).includes("favicon.svg?v="), f + " versions favicon");
  }
  assert.ok(read("index.html").includes("styles.css?v=r11-house-style"));
  assert.ok(read("app/AppModule.tsx").includes('"/app.js?v=r11-house-style"'),
    "app module versioned in step with the stylesheet");
  assert.ok(read("index.html").includes('src="app.js?v=r11-house-style"'));
  /* Classic course scripts are versioned too: unversioned, returning
     browsers served stale course content after R11 (old summaries, search
     missing unit 18). Every CLASSIC_SCRIPTS entry and index.html tag. */
  const classic = ["course.js", "course-judgement.js", "course-enhance.js",
    "course-unit13.js", "course-unit14.js", "course-unit15.js",
    "course-unit16.js", "course-unit17.js", "course-unit18.js",
    "course-studio.js", "course-quizzes.js"];
  for (const c of classic) {
    assert.ok(layout.includes("`/" + c + "?v=${ASSET_VERSION}`"),
      c + " versioned in layout");
    assert.ok(read("index.html").includes('src="' + c + '?v=r11-house-style"'),
      c + " versioned in index.html");
  }
  const vercel = JSON.parse(read("vercel.json"));
  assert.equal(vercel.framework, null);
  const bySource = Object.fromEntries(vercel.headers.map((h) => [h.source, h.headers]));
  for (const src of ["/(.*).css", "/(.*).js", "/favicon.svg"]) {
    const cc = (bySource[src] || []).find((h) => h.key === "Cache-Control");
    assert.equal(cc && cc.value, "public, max-age=0, must-revalidate", src);
  }
  const csp = bySource["/(.*)"].find((h) => h.key === "Content-Security-Policy");
  assert.ok(csp && csp.value.includes("connect-src 'none'"), "CSP untouched");
});
