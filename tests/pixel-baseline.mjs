#!/usr/bin/env node
/* Pixel non-regression baseline — Phase 4 harness cutover.
   `node tests/pixel-baseline.mjs capture` -> PNGs + versioned SHA manifest + DOM assertions
   `node tests/pixel-baseline.mjs compare` -> re-capture and compare (threshold 0)
   Baseline source is the built Next app in out/ (static export), served on a fresh
   threaded server (default http://127.0.0.1:8771/). The 6caa406/806caf9 legacy
   baseline is archived under tests/pixels/archive/6caa406 and is never expected
   for out/. Protocol follows docs/a11y-visual-nonregression-spec.md §4.
   See tests/PIXELS.md for provenance, the font-fallback trade-off and versioning. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "tests", "pixels");
/* Fresh server for out/; :8765/:8766 are the retired legacy hosts. */
const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8771/";
const BASELINE_VERSION = 2;
const BASELINE_LABEL = "next-v1";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MODE = process.argv[2] || "compare";
const WIDTHS = { px320: 320, px390: 390, px719: 719, px720: 720, px1280: 1280 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
/* PNG IHDR: width/height at bytes 16/20. A dimension change means the page
   height drifted between captures — a harness flake, not a slice regression. */
const pngSize = (buf) => ({ w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) });
const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });

/* Discover ids from the served build; nothing is hard-coded to course content. */
const probeCtx = await browser.createBrowserContext();
const probe = await probeCtx.newPage();
const probeFails = [];
probe.on("requestfailed", (r) => {
  if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) return;
  const f = r.failure();
  probeFails.push(r.url() + " :: " + ((f && f.errorText) || "unknown"));
});
/* Freshen the probe page on a dropped subresource; report every failed URL.
   A static server can reset one keep-alive socket during the script burst. */
let meta;
for (let attempt = 1; attempt <= 3; attempt++) {
  probeFails.length = 0;
  try {
    await probe.goto(URL_BASE + "?probe=" + stamp(), { waitUntil: "domcontentloaded" });
    if (probeFails.length) throw new Error("failed requests: " + probeFails.join(" | "));
    await probe.waitForSelector("#app .hero", { timeout: 15000 });
    await probe.waitForFunction(() => Object.keys(window.COURSE_LESSONS || {}).length > 0,
      { timeout: 15000 });
    meta = await probe.evaluate(() => ({
      units: (window.COURSE_UNITS || []).map((u) => u.id),
      lessons: Object.keys(window.COURSE_LESSONS || {}),
    }));
    break;
  } catch (e) {
    if (attempt === 3)
      throw new Error(`probe failed after ${attempt} attempts: ${e.message}; ` +
        `failed requests: ${probeFails.join(" | ") || "none"}`);
    await sleep(300);
  }
}
await probeCtx.close();

const unlocked = (extra) => {
  const s = { done: {}, last: null, xp: 0, hearts: 5, streak: 0,
    lastDay: null, quiz: {}, exams: {} };
  meta.units.forEach((id) => { s.exams[id] = { passed: true, migrated: true }; });
  return Object.assign(s, extra || {});
};
const L = (name) => meta.lessons.find((id) => id === name) || meta.lessons[0];

/* Navigate to an explicit step index — no predicate, no "first match" ambiguity. */
async function openStep(page, id, index) {
  await page.click(`[data-act="open"][data-id="${id}"]`);
  for (let i = 0; i < index; i++)
    await page.evaluate(() => document.querySelector('[data-act="next"]').click());
}

/* Open the first quiz step of a lesson; optionally answer it. */
async function openQuiz(page, id, answer) {
  const index = await page.evaluate((lessonId) =>
    window.COURSE_LESSONS[lessonId].steps.findIndex((s) => s.quiz), id);
  if (index < 0) throw new Error("no quiz step in " + id);
  await openStep(page, id, index);
  if (!answer) return;
  const picked = await page.evaluate((args) => {
    const st = window.COURSE_LESSONS[args.id].steps[args.i];
    let idx = st.quiz.choices.findIndex((c) => c.ok);
    if (args.answer === "wrong") idx = idx === 0 ? 1 : 0;
    const btn = document.querySelector(`[data-act="answer"][data-i="${idx}"]`);
    if (!btn) return false;
    btn.click();
    return true;
  }, { id, i: index, answer });
  if (!picked) throw new Error("no answer button in " + id);
}

/* Walk a lesson to its result card, answering every quiz on the way. */
async function finishLesson(page, id, answer) {
  await page.click(`[data-act="open"][data-id="${id}"]`);
  const reached = await page.evaluate((args) => {
    const steps = window.COURSE_LESSONS[args.id].steps;
    for (let i = 0; i < steps.length + 2; i++) {
      if (document.querySelector("#app .resultcard")) return true;
      if (steps[i] && steps[i].quiz) {
        let idx = steps[i].quiz.choices.findIndex((c) => c.ok);
        if (args.answer === "wrong") idx = idx === 0 ? 1 : 0;
        const btn = document.querySelector(`[data-act="answer"][data-i="${idx}"]`);
        if (btn) btn.click();
      }
      const next = document.querySelector('[data-act="next"]');
      if (!next || next.disabled) return false;
      next.click();
    }
    return !!document.querySelector("#app .resultcard");
  }, { id, answer });
  if (!reached) throw new Error("result card not reached in " + id);
}

const CASES = [
  { name: "01-home-fresh", widths: ["px390", "px1280"], seed: () => unlocked(), prep: async () => {} },
  { name: "02-home-progress", widths: ["px390", "px1280"],
    seed: () => unlocked({ done: { [meta.lessons[0]]: true }, last: meta.lessons[1], xp: 40, hearts: 4 }),
    prep: async () => {} },
  { name: "03-minimal-scene", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("request-lifecycle"), step: 0 },
    prep: (p) => openStep(p, L("request-lifecycle"), 0) },
  { name: "04-quiz-unanswered", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("request-lifecycle"), step: 9 }, expectQuizAnswered: 0,
    prep: (p) => openQuiz(p, L("request-lifecycle")) },
  { name: "05-quiz-correct", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("request-lifecycle"), step: 9 }, expectQuizAnswered: 1,
    prep: (p) => openQuiz(p, L("request-lifecycle"), "correct") },
  { name: "05-quiz-wrong", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("request-lifecycle"), step: 9 }, expectQuizAnswered: 1,
    prep: (p) => openQuiz(p, L("request-lifecycle"), "wrong") },
  { name: "06-diagram-simple", widths: ["px320", "px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("request-lifecycle"), step: 1 },
    prep: (p) => openStep(p, L("request-lifecycle"), 1) },
  { name: "07-diagram-dense-zone", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("napkin-math"), step: 3 },
    prep: (p) => openStep(p, L("napkin-math"), 3) },
  { name: "07-diagram-dense-links", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("storage-engines"), step: 6 },
    prep: (p) => openStep(p, L("storage-engines"), 6) },
  { name: "08-special-ring", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("consistent-hashing"), step: 1 },
    prep: (p) => openStep(p, L("consistent-hashing"), 1) },
  { name: "08-special-ghost", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("vertical-horizontal"), step: 3 },
    prep: (p) => openStep(p, L("vertical-horizontal"), 3) },
  { name: "08-special-panel", widths: ["px390", "px1280"], seed: () => unlocked(),
    assert: { lesson: L("guarantees-tradeoffs"), step: 3 },
    prep: (p) => openStep(p, L("guarantees-tradeoffs"), 3) },
  { name: "09-result-pass", widths: ["px390", "px1280"], seed: () => unlocked(),
    prep: (p) => finishLesson(p, L("request-lifecycle"), "correct") },
  { name: "09-result-fail", widths: ["px390", "px1280"], seed: () => unlocked(),
    prep: (p) => finishLesson(p, L("request-lifecycle"), "wrong") },
  { name: "10-exam-question", widths: ["px390", "px1280"], seed: () => unlocked(),
    prep: (p) => p.click('[data-act="exam"][data-ui="0"]') },
  { name: "11-review-question", widths: ["px390", "px1280"], seed: () => unlocked(),
    prep: (p) => p.click('[data-act="review"]') },
  { name: "12-theme-dark", widths: ["px390", "px1280"], seed: () => unlocked(),
    prep: (p) => p.click('[data-act="theme"]') },
  { name: "13-breakpoint-diagram", widths: ["px320", "px390", "px719", "px720", "px1280"],
    seed: () => unlocked(), assert: { lesson: L("request-lifecycle"), step: 8 },
    prep: (p) => openStep(p, L("request-lifecycle"), 8) }
];

async function captureCase(c, width) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  const netFails = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => {
    const u = r.url();
    /* Font requests are aborted on purpose for deterministic capture (PIXELS.md). */
    if (/fonts\.(googleapis|gstatic)\.com/.test(u)) return;
    const f = r.failure();
    netFails.push(u + " :: " + ((f && f.errorText) || "unknown"));
  });
  page.on("console", (m) => {
    const t = m.text();
    if (m.type() === "error" && !t.startsWith("Failed to load resource"))
      errors.push("console: " + t);
  });
  /* Determinism: block external webfonts (see tests/PIXELS.md). */
  await page.setRequestInterception(true);
  page.on("request", (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) r.abort().catch(() => {});
    else r.continue().catch(() => {});
  });
  await page.setViewport({ width, height: 844, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  const state = JSON.stringify(c.seed());
  await page.evaluateOnNewDocument((s) => {
    let seed = 0x2f6e2b1;
    Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    localStorage.clear();
    localStorage.setItem("boxes-and-arrows-v3", s);
    localStorage.setItem("boxes-and-arrows-theme", "light");
  }, state);
  await page.goto(URL_BASE + "?t=" + stamp(), { waitUntil: "domcontentloaded" });
  if (netFails.length) throw new Error("failed requests: " + netFails.join(" | "));
  try { await page.waitForSelector("#app .hero", { timeout: 15000 }); }
  catch (e) { throw new Error("boot timeout; failed requests: " + (netFails.join(" | ") || "none")); }
  if (netFails.length) throw new Error("failed requests: " + netFails.join(" | "));
  await page.waitForFunction(() => !document.getElementById("splash"), { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await c.prep(page);
  const facts = await page.evaluate((a) => {
    const st = a ? window.COURSE_LESSONS[a.lesson].steps[a.step] : null;
    const sc = st && st.scene;
    let quizAnswered = 0;
    try { quizAnswered = Object.keys(JSON.parse(localStorage.getItem("boxes-and-arrows-v3") || "{}").quiz || {}).length; } catch (e) {}
    return {
      lesson: a ? a.lesson : null, step: a ? a.step : null,
      entities: sc ? sc.entities.length : 0,
      links: sc ? (sc.links || []).length : 0,
      types: sc ? [...new Set(sc.entities.map((e) => e.type))].sort() : [],
      quiz: !!(st && st.quiz), quizAnswered,
      view: document.querySelector("#app .resultcard") ? "result" :
        document.querySelector("#app .quiz") ? "quiz" :
        document.querySelector("#app .diagram") ? "lesson" : "home",
      svg: !!document.querySelector("#app .diagram svg")
    };
  }, c.assert || null);
  if (c.assert && facts.entities === 0 && !facts.quiz && c.name !== "08-special-panel")
    throw new Error("scene assertion failed: " + JSON.stringify(facts));
  if (c.expectQuizAnswered !== undefined && facts.quizAnswered !== c.expectQuizAnswered)
    throw new Error(`quiz state: expected ${c.expectQuizAnswered} answered, got ${facts.quizAnswered}`);
  await page.evaluate(() => {
    document.querySelectorAll(".mascot-dock, canvas.confetti")
      .forEach((el) => el.style.setProperty("visibility", "hidden", "important"));
    window.scrollTo(0, 0);
    /* §2 now leaves real focus on h1.ltitle/.q-q after a transition. Blur before
       capture so a legitimate focus ring is never read as a pixel regression. */
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  });
  await sleep(300);
  const png = await page.screenshot({ fullPage: true });
  const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  await ctx.close();
  if (errors.length) throw new Error(errors.join(" | "));
  if (over) throw new Error("horizontal overflow");
  return { png, facts };
}

if (!["capture", "compare"].includes(MODE)) {
  console.error("usage: node tests/pixel-baseline.mjs [capture|compare]");
  process.exit(2);
}
/* Re-baselining is a deliberate, one-off act: require an explicit opt-in so an
   accidental `capture` can never silently replace the expected hashes. */
if (MODE === "capture" && process.env.INTENTIONAL_REBASELINE !== "1") {
  console.error("capture replaces the expected baseline. Re-baseline intentionally with:\n" +
    "  INTENTIONAL_REBASELINE=1 APP_URL=<fresh out/ server> node tests/pixel-baseline.mjs capture");
  process.exit(2);
}
if (MODE === "capture") fs.mkdirSync(OUT, { recursive: true });
const manifestPath = path.join(OUT, "manifest.json");
const assertPath = path.join(OUT, "assertions.json");
/* A versioned manifest keeps the archived 6caa406/806caf9 hashes out of the
   compare path — they describe the legacy host, not the statically exported app. */
function readVersioned(file) {
  const doc = JSON.parse(fs.readFileSync(file, "utf8"));
  if (doc.version !== BASELINE_VERSION || doc.label !== BASELINE_LABEL || !doc.cases)
    throw new Error(`${file}: expected ${BASELINE_LABEL} v${BASELINE_VERSION}; ` +
      "legacy/unversioned baselines must not be used as expected for out/");
  return doc;
}
let manifest = {
  version: BASELINE_VERSION, label: BASELINE_LABEL,
  source: URL_BASE, capturedAt: new Date().toISOString(), cases: {},
};
let assertions = { version: BASELINE_VERSION, label: BASELINE_LABEL, cases: {} };
if (MODE === "compare") {
  manifest = readVersioned(manifestPath);
  assertions = readVersioned(assertPath);
  console.log(`baseline: ${manifest.label} v${manifest.version} from ${manifest.source}`);
}
let failures = 0, total = 0;
for (const c of CASES) {
  for (const w of c.widths) {
    total++;
    const key = c.name + "__" + w + ".png";
    let done = false;
    for (let attempt = 1; attempt <= 3 && !done; attempt++) {
      try {
        const { png, facts } = await captureCase(c, WIDTHS[w]);
        if (MODE === "capture") {
          fs.writeFileSync(path.join(OUT, key), png);
          manifest.cases[key] = hash(png);
          assertions.cases[key] = facts;
        } else {
          const want = manifest.cases[key];
          if (!want) { console.log(`FAIL ${key}: no baseline`); failures++; }
          else {
            const base = pngSize(fs.readFileSync(path.join(OUT, key)));
            const now = pngSize(png);
            if (base.w !== now.w || base.h !== now.h) {
              console.log(`FLAKE ${key}: page size ${base.w}x${base.h} -> ${now.w}x${now.h}; re-capture before judging the slice`);
              failures++;
            } else if (hash(png) !== want) { console.log(`FAIL ${key}: pixel diff`); failures++; }
            else if (JSON.stringify(facts) !== JSON.stringify(assertions.cases[key])) {
              console.log(`FAIL ${key}: DOM assertion drift`); failures++;
            }
          }
        }
        done = true;
      } catch (e) {
        if (attempt === 3) { console.log(`FAIL ${key}: ${e.message}`); failures++; }
        else await sleep(500);
      }
    }
  }
}
if (MODE === "capture") {
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
  fs.writeFileSync(assertPath, JSON.stringify(assertions, null, 2) + "\n");
}
await browser.close();
console.log(`${MODE}: ${total - failures}/${total} cases ok ` +
  `(baseline ${manifest.label} v${manifest.version}, app ${URL_BASE})`);
process.exit(failures ? 1 : 0);
