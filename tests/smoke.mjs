#!/usr/bin/env node
/* Regression harness for the boxes-and-arrows app.
   `node tests/smoke.mjs capture` records the current rendered HTML of the
   representative views into tests/fixtures; `node tests/smoke.mjs compare`
   re-renders them and fails on any HTML difference or console error.
   Phase 4 cutover: defaults to the built Next app in out/, served from a fresh
   threaded server on http://127.0.0.1:8771/ (APP_URL overrides). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "tests", "fixtures");
const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8771/";
const CHROME = process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const MODE = process.argv[2] || "compare";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stamp = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const netFails = [];

async function launch() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage();
  page.on("requestfailed", (r) => {
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) return;
    const f = r.failure();
    netFails.push(r.url() + " :: " + ((f && f.errorText) || "unknown"));
  });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  /* Deterministic picks: exam/review shuffles and the mascot roll use Math.random. */
  await page.evaluateOnNewDocument(() => {
    let seed = 0x2f6e2b1;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  });
  return { browser, page };
}

/* A burst of classic scripts can trip a static server's keep-alive socket once;
   retry the navigation and name every failed asset if it persists. */
async function loadApp(page) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    netFails.length = 0;
    try {
      await page.goto(URL_BASE + "?t=" + stamp(), { waitUntil: "domcontentloaded" });
      if (netFails.length) throw new Error("failed requests: " + netFails.join(" | "));
      await page.waitForSelector("#app .hero", { timeout: 10000 });
      /* Course data must be complete before scenarios pick lessons by index. */
      await page.waitForFunction(() => Object.keys(window.COURSE_LESSONS || {}).length > 0,
        { timeout: 10000 });
      return;
    } catch (e) {
      if (attempt === 3)
        throw new Error(`boot failed after ${attempt} attempts: ${e.message}; ` +
          `failed requests: ${netFails.join(" | ") || "none"}`);
      await sleep(300);
    }
  }
}

async function boot(page) { await loadApp(page); }

/* Build a state that unlocks every unit without marking any lesson done. */
async function seed(page, mutations) {
  await page.evaluate((extra) => {
    const units = window.COURSE_UNITS || [];
    const fresh = { done: {}, last: null, xp: 0, hearts: 5, streak: 0,
      lastDay: null, quiz: {}, exams: {} };
    units.forEach((u) => { fresh.exams[u.id] = { passed: true, migrated: true }; });
    Object.assign(fresh, extra || {});
    localStorage.clear();
    localStorage.setItem("boxes-and-arrows-v3", JSON.stringify(fresh));
  }, mutations || {});
  await loadApp(page);
}

const SCENARIOS = {
  /* Home with a fresh, fully unlocked progress object. */
  async home(page) {
    await seed(page, {});
    return page.$eval("#app", (el) => el.innerHTML);
  },

  /* The design studio: open the URL shortener brief at its first stage. */
  async studio(page) {
    await seed(page, { done: { "design-url-shortener": true } });
    await page.click('[data-act="openstudio"][data-id="url-shortener"]');
    await page.waitForSelector("#app .st-rank");
    return page.$eval("#app", (el) => el.innerHTML);
  },

  /* A quiz step: walk to the first step that renders .quiz. */
  async quiz(page) {
    const id = await page.evaluate(() =>
      Object.keys(window.COURSE_LESSONS).find((k) =>
        window.COURSE_LESSONS[k].steps.some((s) => s.quiz)));
    if (!id) throw new Error("no lesson with a quiz step");
    await page.click(`[data-act="open"][data-id="${id}"]`);
    const found = await page.evaluate(() => {
      for (let i = 0; i < 80; i++) {
        if (document.querySelector("#app .quiz")) return true;
        const next = document.querySelector('[data-act="next"]');
        if (!next || next.disabled) return false;
        next.click();
      }
      return false;
    });
    if (!found) throw new Error("quiz step not reached in " + id);
    return page.$eval("#app", (el) => el.innerHTML);
  },

  /* A diagram step: walk to the first step with a rendered SVG diagram. */
  async diagram(page) {
    const id = await page.evaluate(() =>
      Object.keys(window.COURSE_LESSONS).find((k) =>
        window.COURSE_LESSONS[k].steps.some((s) => s.scene && s.scene.entities &&
          s.scene.entities.some((e) => e.type !== "panel"))));
    if (!id) throw new Error("no lesson with a diagram step");
    await page.click(`[data-act="open"][data-id="${id}"]`);
    const found = await page.evaluate(() => {
      for (let i = 0; i < 80; i++) {
        if (document.querySelector("#app .diagram svg")) return true;
        const next = document.querySelector('[data-act="next"]');
        if (!next || next.disabled) return false;
        next.click();
      }
      return false;
    });
    if (!found) throw new Error("diagram step not reached in " + id);
    return page.$eval("#app", (el) => el.innerHTML);
  },

  /* A result card: answer a multi-question lesson correctly and finish it. */
  async result(page) {
    const id = await page.evaluate(() =>
      Object.keys(window.COURSE_LESSONS).find((k) =>
        window.COURSE_LESSONS[k].steps.filter((s) => s.quiz).length >= 2));
    if (!id) throw new Error("no lesson with two quiz steps");
    await page.click(`[data-act="open"][data-id="${id}"]`);
    const reached = await page.evaluate((lessonId) => {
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
    if (!reached) throw new Error("result card not reached in " + id);
    return page.$eval("#app .resultcard", (el) => el.outerHTML);
  },
};

function firstDiff(a, b) {
  const al = a.split("\n"), bl = b.split("\n");
  const n = Math.min(al.length, bl.length);
  for (let i = 0; i < n; i++) {
    if (al[i] !== bl[i]) {
      const lo = Math.max(0, i - 2), hi = Math.min(n, i + 3);
      return `line ${i + 1}:\n${al.slice(lo, i).map((s) => "  - " + s).join("\n")}\n` +
        `  - ${al[i]}\n  + ${bl[i]}\n` +
        bl.slice(i + 1, hi).map((s) => "  + " + s).join("\n");
    }
  }
  if (al.length !== bl.length)
    return `line count ${al.length} -> ${bl.length} (first ${n} lines identical)`;
  return "";
}

async function main() {
  if (!["capture", "compare", "check"].includes(MODE))
    throw new Error("usage: node tests/smoke.mjs [capture|compare|check]");
  fs.mkdirSync(FIXTURES, { recursive: true });
  const { browser, page } = await launch();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push("console: " + m.text());
  });
  let failures = 0;
  try {
    await boot(page);
    for (const [name, run] of Object.entries(SCENARIOS)) {
      errors.length = 0;
      let html;
      try {
        html = await run(page);
      } catch (e) {
        console.error(`FAIL ${name}: ${e.message}`);
        failures++;
        continue;
      }
      await sleep(50);
      if (errors.length) {
        console.error(`FAIL ${name}: console errors:\n  ${errors.join("\n  ")}`);
        failures++;
      }
      const file = path.join(FIXTURES, name + ".html");
      if (MODE === "capture") {
        fs.writeFileSync(file, html);
        console.log(`captured ${name} (${html.length} chars)`);
      } else if (MODE === "compare") {
        if (!fs.existsSync(file)) {
          console.error(`FAIL ${name}: missing baseline ${file}`);
          failures++;
        } else {
          const base = fs.readFileSync(file, "utf8");
          const d = firstDiff(base, html);
          if (d) { console.error(`FAIL ${name}: HTML differs — ${d}`); failures++; }
          else console.log(`ok ${name} (${html.length} chars)`);
        }
      } else console.log(`ok ${name} (${html.length} chars, no console errors)`);
      /* Re-seed between scenarios so clicks in one cannot leak into the next. */
      await seed(page, {});
    }
  } finally {
    await browser.close();
  }
  if (failures) {
    console.error(`${failures} smoke scenario(s) failed`);
    process.exitCode = 1;
  } else console.log("smoke harness: all scenarios passed");
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
