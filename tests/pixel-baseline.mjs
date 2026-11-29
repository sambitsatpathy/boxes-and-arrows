#!/usr/bin/env node
/* Pixel non-regression baseline for the module refactor.
   `node tests/pixel-baseline.mjs capture` -> PNGs + SHA manifest + DOM assertions
   `node tests/pixel-baseline.mjs compare` -> re-capture and compare (threshold 0)
   Baseline must be captured from a clean worktree at 806caf9 (separate server).
   Protocol follows docs/a11y-visual-nonregression-spec.md §4.
   See tests/PIXELS.md for provenance and the font-fallback trade-off. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "tests", "pixels");
const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8766/";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MODE = process.argv[2] || "compare";
const WIDTHS = { px320: 320, px390: 390, px719: 719, px720: 720, px1280: 1280 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });

/* Discover ids from the served build; nothing is hard-coded to course content. */
const probeCtx = await browser.createBrowserContext();
const probe = await probeCtx.newPage();
await probe.goto(URL_BASE + "?probe=" + stamp(), { waitUntil: "domcontentloaded" });
await probe.waitForSelector("#app .hero", { timeout: 15000 });
const meta = await probe.evaluate(() => ({
  units: (window.COURSE_UNITS || []).map((u) => u.id),
  lessons: Object.keys(window.COURSE_LESSONS || {}),
}));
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
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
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
  await page.waitForSelector("#app .hero", { timeout: 15000 });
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
if (MODE === "capture") fs.mkdirSync(OUT, { recursive: true });
const manifestPath = path.join(OUT, "manifest.json");
const assertPath = path.join(OUT, "assertions.json");
const manifest = MODE === "compare" ? JSON.parse(fs.readFileSync(manifestPath, "utf8")) : {};
const assertions = MODE === "compare" ? JSON.parse(fs.readFileSync(assertPath, "utf8")) : {};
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
          manifest[key] = hash(png);
          assertions[key] = facts;
        } else {
          const want = manifest[key];
          if (!want) { console.log(`FAIL ${key}: no baseline`); failures++; }
          else if (hash(png) !== want) { console.log(`FAIL ${key}: pixel diff`); failures++; }
          else if (JSON.stringify(facts) !== JSON.stringify(assertions[key])) {
            console.log(`FAIL ${key}: DOM assertion drift`); failures++;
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
console.log(`${MODE}: ${total - failures}/${total} cases ok`);
process.exit(failures ? 1 : 0);
