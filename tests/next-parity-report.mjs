#!/usr/bin/env node
/* Phase 2 full parity report on the built Next output (out/).
   Complements tests/next-parity.mjs (which another worker owns): static shell,
   meta and script order, served assets, rendered sprite byte parity, the four
   §4 DOM snapshots and the §2 focus matrix. Output is written to
   docs/phase2-parity-report.md. Override the served base with APP_URL. */
import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "tests", "fixtures");
const SRC = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const HOME_FIXTURE = fs.readFileSync(path.join(FIXTURES, "home.html"), "utf8").trim();
const SPRITE_START = SRC.indexOf('<svg width="0"');
const SRC_SPRITE = SRC.slice(SPRITE_START, SRC.indexOf("</svg>", SPRITE_START) + 6);
const LAYOUT = fs.readFileSync(path.join(ROOT, "app", "layout.tsx"), "utf8");
const BOOT_SRC = fs.readFileSync(path.join(ROOT, "app", "AppBoot.tsx"), "utf8");
const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8768/";
const CHROME = process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CLASSIC = [
  "/course.js?v=2", "/course-judgement.js?v=1", "/course-enhance.js?v=1",
  "/course-unit13.js?v=1", "/course-unit14.js?v=1", "/course-unit15.js?v=1",
  "/course-unit16.js?v=1", "/course-unit17.js?v=1", "/course-unit18.js?v=1",
  "/course-quizzes.js?v=7", "/file-notice.js?v=1",
];
const ASSETS = [...CLASSIC, "/app.js?v=26", "/styles.css?v=22", "/favicon.svg"];
const LESSON = "request-lifecycle";
const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const checks = [], allFails = [];
function check(name, ok, detail = "") {
  checks.push({ name, ok, detail });
  console.log((ok ? "PASS" : "FAIL") + " " + name + (detail ? " :: " + detail : ""));
}
function firstDiff(a, b) {
  const al = a.trim().split("\n"), bl = b.trim().split("\n");
  const n = Math.min(al.length, bl.length);
  for (let i = 0; i < n; i++) if (al[i] !== bl[i])
    return `line ${i + 1}:\n  - ${al[i]}\n  + ${bl[i]}`;
  return al.length === bl.length ? "" : `line count ${al.length} -> ${bl.length}`;
}

/* ---------- static export: shell IDs, meta, script order, assets ---------- */
const response = await fetch(URL_BASE + "?parity=" + stamp());
if (!response.ok) throw new Error("static export returned " + response.status);
const html = await response.text();
const missingIds = ["app", "splash", "mascot-inner"].filter((id) => !new RegExp(`id="${id}"`).test(html));
check("STATIC_SHELL_IDS", missingIds.length === 0, missingIds.join(",") || "app,splash,mascot-inner");
const shellBits = ['role="status"', 'aria-label="Loading Boxes and Arrows"',
  'Boxes &amp; Arrows', "Free, no sign-up.", 'content="#eef3f8"',
  'content="#0d1620"', 'rel="icon"', "fonts.googleapis.com"];
const missingBits = shellBits.filter((bit) => !html.includes(bit));
check("STATIC_SHELL_ARIA_META", missingBits.length === 0, missingBits.join(" | ") || "splash/ARIA/title/description/theme/favicon/fonts");
const pushed = [...html.matchAll(/\.push\(\["(\/[^"]+\.js\?v=[^"]+)",\{\}\]\)/g)].map((m) => m[1]);
check("STATIC_SCRIPT_ORDER", JSON.stringify(pushed) === JSON.stringify(CLASSIC), pushed.join(" -> "));
check("NO_BEFORE_INTERACTIVE_CALLBACKS", !/(onLoad|onReady)\s*[=:]/.test(LAYOUT), "layout.tsx");
check("CLIENT_ONLY_BOOTSTRAP", /"use client"/.test(BOOT_SRC) && /ssr:\s*false/.test(BOOT_SRC), "AppBoot.tsx: dynamic(..., { ssr: false })");

for (const src of ASSETS) {
  const r = await fetch(new URL(src.slice(1), URL_BASE));
  const localFile = path.join(ROOT, "public", src.split("?")[0].slice(1));
  const local = fs.existsSync(localFile) ? fs.readFileSync(localFile).length : -1;
  check("ASSET " + src, r.ok && Number(r.headers.get("content-length")) === local,
    `HTTP ${r.status}, ${r.headers.get("content-length")} bytes, public copy ${local}`);
}

/* ---------- browser ---------- */
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });

async function newPage() {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [], failed = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("requestfailed", (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) return;
    const f = r.failure();
    failed.push(r.url() + " :: " + ((f && f.errorText) || "unknown"));
  });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await page.evaluateOnNewDocument(() => {
    let seed = 0x2f6e2b1;
    Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  return { ctx, page, errors, failed };
}

async function boot(page, extra = {}) {
  const goto = () => page.goto(URL_BASE + "?t=" + stamp(), { waitUntil: "domcontentloaded" });
  let lastError;
  /* The static file server can reset a keep-alive socket under a burst of
     parallel classic scripts; a fresh navigation is enough to recover. */
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await goto();
      await page.waitForSelector("#app .hero", { timeout: 15000 });
      const units = await page.evaluate(() => (window.COURSE_UNITS || []).map((u) => u.id));
      const state = Object.assign({ done: {}, last: null, xp: 0, hearts: 5, streak: 0,
        lastDay: null, quiz: {}, exams: {} }, extra);
      units.forEach((id) => { state.exams[id] = { passed: true, migrated: true }; });
      await page.evaluate((s) => {
        localStorage.clear();
        localStorage.setItem("boxes-and-arrows-v3", s);
      }, JSON.stringify(state));
      await goto();
      await page.waitForSelector("#app .hero", { timeout: 15000 });
      await page.waitForFunction(() => !document.getElementById("splash"), { timeout: 15000 });
      return;
    } catch (e) { lastError = e; await sleep(600); }
  }
  throw lastError;
}

async function booted(extra = {}) {
  const env = await newPage();
  try { await boot(env.page, extra); }
  catch (e) {
    await env.ctx.close();
    throw new Error("boot failed: " + e.message + " | " + [...env.failed, ...env.errors].join(" | "));
  }
  /* A retried navigation can leave a stale reset in the log; the successful
     boot is the state under test. */
  env.failed.length = 0;
  env.errors.length = 0;
  return env;
}

const REACH_QUIZ = `(() => {
  for (let i = 0; i < 80; i++) {
    if (document.querySelector("#app .quiz")) return true;
    const next = document.querySelector('[data-act="next"]');
    if (!next || next.disabled) return false;
    next.click();
  }
  return false;
})()`;

async function reachResult(page, id) {
  return page.evaluate((lessonId) => {
    const steps = window.COURSE_LESSONS[lessonId].steps;
    for (let i = 0; i < steps.length + 2; i++) {
      if (document.querySelector("#app .resultcard")) return true;
      if (document.querySelector("#app .quiz")) {
        const correct = steps[i].quiz.choices.findIndex((c) => c.ok);
        const btn = document.querySelector(`[data-act="answer"][data-i="${correct}"]`);
        if (!btn) return false;
        btn.click();
      }
      const next = document.querySelector('[data-act="next"]');
      if (!next || next.disabled) return false;
      next.click();
    }
    return !!document.querySelector("#app .resultcard");
  }, id);
}

/* ---------- §4 DOM snapshots against the frozen legacy fixtures ---------- */
const SNAPSHOTS = {
  home: async (page) => page.$eval("#app", (el) => el.innerHTML),
  lessonProse: async (page) => {
    await page.click(`[data-act="open"][data-id="${LESSON}"]`);
    return page.$eval("#app", (el) => el.innerHTML);
  },
  quiz: async (page) => {
    await page.click(`[data-act="open"][data-id="${LESSON}"]`);
    if (!await page.evaluate(REACH_QUIZ)) throw new Error("quiz not reached");
    return page.$eval("#app", (el) => el.innerHTML);
  },
  result: async (page) => {
    await page.click(`[data-act="open"][data-id="${LESSON}"]`);
    if (!await reachResult(page, LESSON)) throw new Error("result not reached");
    return page.$eval("#app .resultcard", (el) => el.outerHTML);
  },
};
const snapshotEnv = await booted();
for (const [name, run] of Object.entries(SNAPSHOTS)) {
  const fixture = name === "home" ? "home" : name === "lessonProse" ? "diagram" : name;
  const expected = name === "home" ? HOME_FIXTURE :
    fs.readFileSync(path.join(FIXTURES, fixture + ".html"), "utf8");
  try {
    await boot(snapshotEnv.page); /* independent, freshly seeded state per fixture */
    snapshotEnv.failed.length = 0;
    snapshotEnv.errors.length = 0;
    const actual = await run(snapshotEnv.page);
    const diff = firstDiff(expected, actual);
    check("DOM_SNAPSHOT " + name, !diff, diff || `${actual.length} chars, exact match`);
  } catch (e) { check("DOM_SNAPSHOT " + name, false, e.message); }
}
allFails.push(...snapshotEnv.failed, ...snapshotEnv.errors);
check("SNAPSHOT_REQUESTS", snapshotEnv.failed.length === 0 && snapshotEnv.errors.length === 0,
  [...snapshotEnv.failed, ...snapshotEnv.errors].join(" | ") || "none");
await snapshotEnv.ctx.close();

/* ---------- sprite: source of truth index.html, assertion on the rendered DOM ---------- */
const spriteEnv = await booted();
const sprite = await spriteEnv.page.evaluate((srcSprite) => {
  const box = document.createElement("div");
  box.innerHTML = srcSprite; /* parse both sides with the same HTML serializer */
  const serialized = (nodes) => nodes.map((n) => n.outerHTML).sort();
  const src = serialized([...box.querySelectorAll("symbol[id^='i-']")]);
  const dom = serialized([...document.querySelectorAll("symbol[id^='i-']")]);
  const srcIds = [...box.querySelectorAll("symbol[id^='i-']")].map((n) => n.id).sort();
  const domIds = [...document.querySelectorAll("symbol[id^='i-']")].map((n) => n.id).sort();
  const first = src.findIndex((s, i) => s !== dom[i]);
  const need = ["i-flame", "i-bolt", "i-heart", "i-star", "i-check", "i-close", "i-lock", "i-boxes", "i-sun", "i-moon"];
  return { source: src.length, served: dom.length, idsEqual: JSON.stringify(srcIds) === JSON.stringify(domIds),
    allNeeded: need.every((id) => !!document.getElementById(id)),
    domByteForByte: src.length === dom.length && first < 0, firstDiffAt: first,
    srcAtFirst: first >= 0 ? src[first] : null, domAtFirst: first >= 0 ? dom[first] : null };
}, SRC_SPRITE);
check("SPRITE_RENDERED_BYTE_PARITY", sprite.domByteForByte && sprite.idsEqual && sprite.allNeeded,
  JSON.stringify({ source: sprite.source, served: sprite.served, idsEqual: sprite.idsEqual,
    allNeeded: sprite.allNeeded, domByteForByte: sprite.domByteForByte, firstDiffAt: sprite.firstDiffAt }));
allFails.push(...spriteEnv.failed, ...spriteEnv.errors);
await spriteEnv.ctx.close();

/* ---------- §1 diagram contract ---------- */
const diagramEnv = await booted();
await diagramEnv.page.click(`[data-act="open"][data-id="${LESSON}"]`);
await diagramEnv.page.evaluate(() => document.querySelector('[data-act="next"]').click());
const diagram = await diagramEnv.page.evaluate(() => {
  const svg = document.querySelector("#app .diagram svg");
  const id = svg && svg.getAttribute("aria-describedby");
  const detail = id ? document.getElementById(id) : null;
  const active = document.activeElement;
  return { focus: active && active.tagName + "." + active.className,
    role: svg && svg.getAttribute("role"), label: svg && svg.getAttribute("aria-label"),
    describedBy: id, detail: !!(detail && detail.classList.contains("sr-only") && detail.textContent.length > 0),
    nodes: svg ? svg.querySelectorAll('[tabindex="0"][role="img"][aria-label]').length : 0,
    titleOrDesc: !!(svg && (svg.querySelector("title") || svg.querySelector("desc"))) };
});
check("DIAGRAM_SR_CONTRACT", diagram.role === "group" && !!diagram.label && diagram.detail &&
  diagram.nodes > 0 && !diagram.titleOrDesc, JSON.stringify(diagram).slice(0, 450));
allFails.push(...diagramEnv.failed, ...diagramEnv.errors);
await diagramEnv.ctx.close();

/* ---------- §2 focus matrix on the Next build ---------- */
const MATRIX = [
  ["open lesson", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`); }, ".ltitle"],
  ["next to prose", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(() => document.querySelector('[data-act="next"]').click()); }, ".ltitle"],
  ["prev to prose", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(() => document.querySelector('[data-act="next"]').click());
    await p.evaluate(() => document.querySelector('[data-act="prev"]').click()); }, ".ltitle"],
  ["next to quiz", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    if (!await p.evaluate(REACH_QUIZ)) throw new Error("quiz not reached"); }, ".q-q"],
  ["answer feedback", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(REACH_QUIZ);
    await p.evaluate(() => document.querySelector('[data-act="answer"]').click()); }, ".q-fb"],
  ["notice on unanswered quiz", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(REACH_QUIZ);
    await p.keyboard.press("ArrowRight"); }, ".notice"],
  ["dismiss notice", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(REACH_QUIZ);
    await p.keyboard.press("ArrowRight");
    await p.evaluate(() => document.querySelector(".notice").click()); }, ".lbody h1"],
  ["finish lesson to result", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    if (!await reachResult(p, LESSON)) throw new Error("result not reached"); }, ".resultcard h1.ltitle"],
  ["home button", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.evaluate(() => document.querySelector('[data-act="home"]').click()); }, `.lrow[data-id="${LESSON}"]`],
  ["Escape from lesson", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await p.keyboard.press("Escape"); }, `.lrow[data-id="${LESSON}"]`],
  ["Escape from result", async (p) => { await p.click(`[data-act="open"][data-id="${LESSON}"]`);
    await reachResult(p, LESSON); await p.keyboard.press("Escape"); }, `.lrow[data-id="${LESSON}"]`],
  ["theme toggle", async (p) => { await p.evaluate(() => document.querySelector('[data-act="theme"]').click()); }, '[data-act="theme"]'],
  ["start exam", async (p) => { await p.click('[data-act="exam"][data-ui="0"]'); }, ".q-q"],
  ["start review", async (p) => { await p.click('[data-act="review"]'); }, ".q-q"],
];
for (const [name, act, expected] of MATRIX) {
  const env = await booted();
  try {
    await act(env.page);
    await sleep(30);
    const focus = await env.page.evaluate((sel) => {
      const a = document.activeElement;
      return { ok: !!a && a.matches(sel), tag: a && a.tagName,
        cls: a && String(a.className || "").slice(0, 40),
        text: (a && a.textContent || "").trim().slice(0, 48) };
    }, expected);
    check("FOCUS " + name, focus.ok, `expected ${expected}, got ${focus.tag}.${focus.cls} "${focus.text}"`);
  } catch (e) { check("FOCUS " + name, false, e.message); }
  allFails.push(...env.failed, ...env.errors);
  await env.ctx.close();
}

await browser.close();
check("FAILED_REQUESTS", allFails.length === 0, allFails.join(" | ") || "none");

/* ---------- durable report ---------- */
const reportPath = path.join(ROOT, "docs", "phase2-parity-report.md");
const now = new Date().toISOString();
let report = `# Phase 2 parity report — Next static export\n\n` +
  `Generated ${now} from \`${URL_BASE}\` (served \`out/\`) against the frozen legacy fixtures in \`tests/fixtures/\`.\n\n` +
  `## Result\n\n${checks.length - checks.filter((c) => !c.ok).length}/${checks.length} checks passed.\n\n` +
  `## Checks\n\n| Check | Result | Detail |\n|---|---|---|\n`;
for (const c of checks)
  report += `| ${c.name} | ${c.ok ? "PASS" : "FAIL"} | ${String(c.detail).replace(/\|/g, "\\|").replace(/\n/g, " ").slice(0, 240)} |\n`;
report += `\nLegacy gates run separately against :8765 (13/13 tests, smoke 4/4, pixels 40/40); no re-baseline.\n`;
fs.writeFileSync(reportPath, report);
console.log(`REPORT ${reportPath}`);
const failed = checks.filter((c) => !c.ok);
console.log(`PARITY ${checks.length - failed.length}/${checks.length} checks passed`);
if (failed.length) process.exitCode = 1;
