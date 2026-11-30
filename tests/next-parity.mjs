#!/usr/bin/env node
/* Phase 2 parity probe against the built Next output (out/). Prints the
   shell/sprite/focus/a11y facts the migration gate needs; no assertions on
   pixels — those stay in the legacy harness until Phase 4. */
import puppeteer from "puppeteer-core";
import fs from "node:fs";

const SRC = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const HOME_FIXTURE = fs.readFileSync(new URL("./fixtures/home.html", import.meta.url), "utf8").trim();
const SPRITE_START = SRC.indexOf('<svg width="0"');
const SRC_SPRITE = SRC.slice(SPRITE_START, SRC.indexOf("</svg>", SPRITE_START) + 6);

const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8768/";
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const page = await browser.newPage();
const fails = [];
page.on("requestfailed", (r) => fails.push(r.url() + " :: " + ((r.failure() && r.failure().errorText) || "?")));
page.on("pageerror", (e) => fails.push("pageerror: " + e.message));
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);

async function boot() {
  await page.goto(URL_BASE + "?t=" + Date.now(), { waitUntil: "domcontentloaded" });
  try { await page.waitForSelector("#app .hero", { timeout: 15000 }); }
  catch (e) { throw new Error("boot failed: " + (fails.join(" | ") || "no #app .hero")); }
}
await boot();
await page.evaluate(() => {
  const s = { done: {}, last: null, xp: 0, hearts: 5, streak: 0, lastDay: null, quiz: {}, exams: {} };
  COURSE_UNITS.forEach((u) => { s.exams[u.id] = { passed: true, migrated: true }; });
  localStorage.clear();
  localStorage.setItem("boxes-and-arrows-v3", JSON.stringify(s));
});
await boot();

const shell = await page.evaluate((srcSprite) => {
  const syms = [...document.querySelectorAll("symbol[id^='i-']")];
  const box = document.createElement("div");
  box.innerHTML = srcSprite; /* parsed the same way on both sides */
  const need = ["i-flame", "i-bolt", "i-heart", "i-star", "i-check", "i-close", "i-lock", "i-boxes", "i-sun", "i-moon"];
  return {
    symbols: syms.length,
    allNeeded: need.every((id) => !!document.getElementById(id)),
    appChildren: document.querySelector("#app").children.length,
    hero: !!document.querySelector("#app .hero"),
    splash: !!document.getElementById("splash"),
    mascot: !!document.getElementById("mascot-inner"),
    bootFocus: document.activeElement === document.body ? "BODY" : document.activeElement.tagName,
    appHTML: document.querySelector("#app").innerHTML,
    symbolsHTML: syms.map((s) => s.outerHTML).sort(),
    sourceSymbolsHTML: [...box.querySelectorAll("symbol[id^='i-']")].map((s) => s.outerHTML).sort(),
  };
}, SRC_SPRITE);
const servedSymbols = shell.symbolsHTML;
const sourceSymbols = shell.sourceSymbolsHTML;
const appHTML = shell.appHTML;
delete shell.symbolsHTML;
delete shell.sourceSymbolsHTML;
delete shell.appHTML;
console.log("SHELL", JSON.stringify(shell));
console.log("HOME_DOM_PARITY", JSON.stringify({ exact: appHTML === HOME_FIXTURE, nextChars: appHTML.length, legacyChars: HOME_FIXTURE.length }));
console.log("SPRITE_PARITY", JSON.stringify({ source: sourceSymbols.length, served: servedSymbols.length,
  domByteForByte: sourceSymbols.length === servedSymbols.length && sourceSymbols.every((s, i) => s === servedSymbols[i]) }));

await page.click('[data-act="open"][data-id="request-lifecycle"]');
await page.click('[data-act="next"]');
const view = await page.evaluate(() => {
  const a = document.activeElement, svg = document.querySelector(".diagram svg");
  return {
    focus: a.tagName + "." + a.className,
    role: svg && svg.getAttribute("role"),
    label: svg && svg.getAttribute("aria-label"),
    describedBy: svg && svg.getAttribute("aria-describedby"),
    detailFound: !!(svg && document.getElementById(svg.getAttribute("aria-describedby"))),
    tabStops: svg ? svg.querySelectorAll('[tabindex="0"]').length : 0,
  };
});
console.log("VIEW", JSON.stringify(view));
console.log("FAILED_REQUESTS", fails.length ? fails.join(" | ") : "none");
await browser.close();
