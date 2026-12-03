#!/usr/bin/env node
/* Phone-width layout gate (mobile-first). For 320/360/390/430px viewports it fails on:
   - sideways page scroll on the home, lesson and quiz screens;
   - the action-bar buttons wrapping onto two lines;
   - answer feedback (after a wrong answer) not fully visible between the sticky
     header and the fixed action bar.
   Needs a server already serving out/ at APP_URL (default http://127.0.0.1:8771/);
   CHROME_PATH overrides the Mac Chrome default, like the other harnesses. */
import puppeteer from "puppeteer-core";

const URL_BASE = process.env.APP_URL || "http://127.0.0.1:8771/";
const CHROME = process.env.CHROME_PATH ||
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SIZES = [[320, 568], [360, 740], [390, 844], [430, 932]];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const fail = (w, msg) => { fails.push(w + "px: " + msg); console.log("FAIL " + w + "px " + msg); };

const browser = await puppeteer.launch({executablePath: CHROME, headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"]});
try {
  for (const [w, h] of SIZES) {
    const ctx = await browser.createBrowserContext();   /* fresh storage: the quiz must start unanswered */
    const page = await ctx.newPage();
    await page.setViewport({width: w, height: h, isMobile: true, hasTouch: true, deviceScaleFactor: 1});
    await page.setRequestInterception(true);          /* keep Google Fonts out of the check */
    page.on("request", (r) => (/fonts\.(googleapis|gstatic)/.test(r.url()) ? r.abort() : r.continue()));
    await page.goto(URL_BASE, {waitUntil: "load"});
    await page.waitForSelector("#app [data-act]");
    await sleep(1900);                                 /* splash minimum */
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    if ((await overflow()) > 0) fail(w, "home scrolls sideways by " + (await overflow()) + "px");
    await page.click('#app [data-act="continue"], #app [data-act="open"]');
    await sleep(300);
    if ((await overflow()) > 0) fail(w, "lesson scrolls sideways");
    for (let i = 0; i < 9; i++) { await page.keyboard.press("ArrowRight"); await sleep(60); }
    if ((await overflow()) > 0) fail(w, "quiz scrolls sideways");

    const wrapped = await page.$$eval(".lfootin .btn", (bs) => bs.filter((b) => b.getBoundingClientRect().height > 58).length);
    if (wrapped) fail(w, wrapped + " action-bar button(s) wrap onto two lines");

    await page.keyboard.press("1");                    /* slot 1 is a wrong answer for this question */
    await sleep(1200);                                 /* smooth scroll */
    const fb = await page.evaluate(() => {
      const f = document.querySelector(".q-fb"); if (!f) return null;
      const r = f.getBoundingClientRect(), ft = document.querySelector(".lfoot").getBoundingClientRect(),
        lh = document.querySelector(".lhead").getBoundingClientRect();
      return {top: r.top, bottom: r.bottom, footTop: ft.top, headBottom: lh.bottom};
    });
    if (!fb) fail(w, "no feedback rendered after answering");
    else {
      if (fb.bottom > fb.footTop + 1) fail(w, "feedback hidden under the action bar (" + Math.round(fb.bottom - fb.footTop) + "px)");
      if (fb.top < fb.headBottom - 1) fail(w, "feedback top hidden under the sticky header");
    }
    console.log("ok " + w + "x" + h);
    await ctx.close();
  }
} finally { await browser.close(); }
if (fails.length) { console.log(fails.length + " phone-layout failure(s)"); process.exit(1); }
console.log("PHONE LAYOUT PASS: " + SIZES.length + " sizes");
