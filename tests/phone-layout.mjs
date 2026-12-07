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
    await page.waitForFunction(() => !document.getElementById("splash"), {timeout: 6000});   /* splash handover (1.2-2.5 s) */
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    if ((await overflow()) > 0) fail(w, "home scrolls sideways by " + (await overflow()) + "px");
    /* Boot lands on the resume row, so the hero's Continue may sit under the sticky bar at 320px:
       open the resume lesson through its row, which is what a learner would tap. */
    await page.click('#app .resume-target [data-act="open"], #app [data-act="open"]');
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

    /* Spaced review: an old save (no srs) with one missed question must migrate, show the
       due chip without overflow, and open Review on that miss first. */
    const seed = await page.evaluate(() => {
      const id = Object.keys(COURSE_LESSONS).find((k) => COURSE_LESSONS[k].steps.some((st) => st.quiz));
      const L = COURSE_LESSONS[id], qs = L.steps.map((st, i) => [st, i]).filter(([st]) => st.quiz);
      const [st, idx] = qs[qs.length - 1], bad = st.quiz.choices.findIndex((c) => !c.ok);
      const qk = st.qk || (id + "#" + (qs.length - 1));
      localStorage.setItem("boxes-and-arrows-v3", JSON.stringify({v: 3, done: {[id]: true},
        quiz: {[qk]: {picked: bad, ok: false}}, exams: {}, xp: 0, hearts: 5, streak: 0}));
      return {q: st.quiz.q};
    });
    await page.reload({waitUntil: "load"});
    await page.waitForSelector("#app [data-act='review']");
    await sleep(1900);
    const chip = await page.$eval(".duechip", (e) => e.textContent).catch(() => null);
    if (!chip) fail(w, "no due chip on home for a migrated save");
    if ((await overflow()) > 0) fail(w, "home with due chip scrolls sideways");
    const rowH = await page.$eval('[data-act="review"]', (b) => b.getBoundingClientRect().height);
    if (rowH > 58) fail(w, "Review button wraps (" + Math.round(rowH) + "px)");
    await page.evaluate(() => window.scrollTo(0, 0));   /* boot lands on the resume row, below the hero */
    await sleep(200);
    await page.click('[data-act="review"]');
    await sleep(400);
    const first = await page.$eval(".q-q", (e) => e.textContent).catch(() => "");
    if (!first.includes(seed.q.slice(0, 30))) fail(w, "review did not put the missed question first: got [" + first.slice(0,60) + "] want [" + seed.q.slice(0,60) + "]");
    if ((await overflow()) > 0) fail(w, "review scrolls sideways");

    /* Predict-before-reveal: the prompt replaces the step body, options fit the phone, and a
       pick reveals the feedback plus the real step without scrolling sideways. */
    const pid = await page.evaluate(() => {
      const id = Object.keys(COURSE_LESSONS).find((k) => COURSE_LESSONS[k].steps.some((st) => st.predict));
      const exams = {}; COURSE_UNITS.forEach((u) => { exams[u.id] = {passed: true, correct: 1, total: 1}; });
      localStorage.setItem("boxes-and-arrows-v3", JSON.stringify({v: 3, done: {}, exams, hearts: 5}));
      return {id, step: COURSE_LESSONS[id].steps.findIndex((st) => st.predict)};
    });
    await page.reload({waitUntil: "load"});
    await page.waitForSelector("#app [data-act='open']");
    await sleep(1900);
    await page.evaluate((id) => document.querySelector('[data-act="open"][data-id="' + id + '"]').click(), pid.id);
    await sleep(300);
    for (let i = 0; i < pid.step; i++) { await page.keyboard.press("ArrowRight"); await sleep(60); }
    if (!(await page.$(".predict"))) fail(w, "predict prompt missing on its Case step");
    if (await page.$(".diagram svg")) fail(w, "diagram shown before the prediction");
    if ((await overflow()) > 0) fail(w, "predict prompt scrolls sideways");
    const optH = await page.$$eval(".predict .q-opt", (bs) => Math.max(...bs.map((b) => b.getBoundingClientRect().height)));
    if (optH > 120) fail(w, "predict option too tall (" + Math.round(optH) + "px)");
    await page.keyboard.press("2");
    await sleep(900);
    if (!(await page.$(".q-fb"))) fail(w, "no feedback after predicting");
    if (!(await page.$(".diagram svg"))) fail(w, "diagram not revealed after predicting");
    if ((await overflow()) > 0) fail(w, "revealed Case step scrolls sideways");
    /* Design studio: walk every stage of the brief; no sideways scroll, no wrapping action bar. */
    await page.evaluate(() => {
      const exams = {}; COURSE_UNITS.forEach((u) => { exams[u.id] = {passed: true, correct: 1, total: 1}; });
      localStorage.setItem("boxes-and-arrows-v3", JSON.stringify({v: 3, done: {"design-url-shortener": true}, exams, hearts: 5}));
    });
    await page.reload({waitUntil: "load"});
    await page.waitForSelector('#app [data-act="openstudio"]');
    await sleep(1900);
    if ((await overflow()) > 0) fail(w, "home with studio row scrolls sideways");
    await page.evaluate(() => document.querySelector('[data-act="openstudio"]').click());
    await sleep(300);
    const op = (o, v) => page.evaluate((o, v) => document.querySelector('[data-op="' + o + '"]' + (v ? '[data-v="' + v + '"]' : "")).click(), o, v);
    const chk = async (what) => {
      if ((await overflow()) > 0) fail(w, "studio " + what + " scrolls sideways");
      const wr = await page.$$eval(".lfootin .btn", (bs) => bs.filter((b) => b.getBoundingClientRect().height > 58).length);
      if (wr) fail(w, "studio " + what + ": action-bar button wraps");
    };
    await chk("requirements");
    for (const id of ["latency", "availability", "durability"]) await op("rank", id);
    await op("commit"); await sleep(100); await chk("requirements check"); await op("next"); await sleep(100);
    for (const [k, v] of [["writes", "40"], ["peak", "12000"], ["storage", "3"]]) await page.type('[data-num="' + k + '"]', v);
    await chk("numbers"); await op("commit"); await sleep(100); await chk("numbers check"); await op("next"); await sleep(100);
    for (const id of ["app", "cache", "kv", "ids", "stream", "counts", "lb", "sql", "search", "mq", "cdn"]) await op("node", id);
    for (const [a, c] of [["app", "cache"], ["app", "kv"], ["app", "ids"], ["app", "stream"], ["stream", "counts"]]) { await op("link", a); await op("link", c); }
    await chk("boxes"); await op("commit"); await sleep(100); await chk("boxes check"); await op("next"); await sleep(100);
    for (const st of ["bottleneck", "tradeoffs", "failure"]) {
      await page.keyboard.press("1"); await sleep(150); await chk(st); await op("next"); await sleep(100);
    }
    await chk("compare");
    if ((await page.$$(".diagram svg")).length < 2) fail(w, "compare stage should draw both designs");
    /* Blank brief: write a one-liner, tick items, reach the review. */
    await page.evaluate(() => document.querySelector('[data-act="home"]').click());
    await page.waitForSelector('[data-act="openstudio"][data-id="blank"]');
    await sleep(300);
    await page.evaluate(() => document.querySelector('[data-act="openstudio"][data-id="blank"]').click());
    await sleep(300);
    if (await page.$eval('[data-op="next"]', (b) => !b.disabled)) fail(w, "blank brief: Next should wait for the one-liner");
    await page.type("[data-note]", "A photo sharing app for ten million people");
    await chk("blank one-liner");
    for (let i = 0; i < 6; i++) {
      await op("check", "0"); await op("check", "1"); await sleep(80);
      await chk("blank stage " + (i + 1));
      await op("next"); await sleep(100);
    }
    await chk("blank review");
    /* Search and glossary: results lists and long definitions must not scroll sideways. */
    await page.evaluate(() => document.querySelector('[data-act="home"]').click());
    await page.waitForSelector('[data-act="find"]');
    await sleep(200);
    await page.evaluate(() => document.querySelector('[data-act="find"]').click());
    await page.waitForSelector("[data-find]");
    await chk("find glossary");
    await page.type("[data-find]", "cache");
    await sleep(150);
    await chk("find results");
    console.log("ok " + w + "x" + h);
    await ctx.close();
  }
} finally { await browser.close(); }
if (fails.length) { console.log(fails.length + " phone-layout failure(s)"); process.exit(1); }
console.log("PHONE LAYOUT PASS: " + SIZES.length + " sizes");
