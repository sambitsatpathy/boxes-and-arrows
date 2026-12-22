import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIELDS, FIELD_KEYS, DEFAULT_INPUTS, PRESETS, presetById, presetFor,
  cleanInputs, cleanNapkinState, compute, summaryText, encodeInputs,
  decodeInputs, fmtCount, fmtBytes, fmtRate, fmtQps, fmtMagnitude,
  SECONDS_PER_DAY, QPS_PER_SERVER } from "../napkin.js";
import { parseRoute, buildRoute, resolveRoute, routeTitle } from "../router.js";
import { normalizeState, freshState, exportState, importState } from "../storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const near = (a, b, eps = 0.01) => Math.abs(a - b) <= Math.abs(b) * eps + 1e-9;

test("known values: 10M DAU x 1 write is ~116 write QPS", () => {
  const c = compute({ dau: 10000000, writesPerUser: 1, readsPerWrite: 10,
    recordKB: 1, retentionYears: 5, replication: 3, peakFactor: 3, hotSharePct: 20 });
  assert.equal(c.results.writesDay, 10000000);
  assert.equal(c.results.readsDay, 100000000);
  assert.ok(near(c.results.writeQps, 115.74), "10M/86400");
  assert.ok(near(c.results.readQps, 1157.4));
  assert.ok(near(c.results.peakQps, (115.74 + 1157.4) * 3));
  assert.equal(c.results.storageDay, 1e10, "10M writes x 1 KB = 10 GB");
  assert.equal(c.results.storageYear, 3.65e12);
  assert.equal(c.results.storageTotal, 3.65e12 * 15);
  assert.ok(near(c.results.bwIn, 115740, 0.001));
  assert.ok(near(c.results.bwOut, 1157400, 0.001));
  assert.equal(c.results.cacheBytes, 2e9, "20% of a day's 10 GB");
  assert.equal(c.results.servers, Math.ceil(c.results.peakQps / QPS_PER_SERVER));
  assert.equal(SECONDS_PER_DAY, 86400);
});

test("every result carries its working, shortcut stated", () => {
  const c = compute(DEFAULT_INPUTS);
  assert.deepEqual(c.sections.map((s) => s.title),
    ["Traffic", "Storage", "Bandwidth", "Cache and servers"]);
  for (const s of c.sections) for (const r of s.rows) {
    assert.ok(r.label && r.value && r.working.length > 20, r.label);
    assert.ok(!/NaN|Infinity|undefined/.test(r.value + r.working), r.label);
  }
  const all = c.sections.flatMap((s) => s.rows.map((r) => r.working)).join(" ");
  assert.match(all, /86,400 seconds — round it to 10⁵/, "napkin shortcut named");
  assert.match(all, /state your own number/, "server assumption labelled");
  assert.match(all, /80\/20|hot 20%/, "hot-set share named");
});

test("presets: four, sane numbers, custom detection", () => {
  assert.deepEqual(PRESETS.map((p) => p.id),
    ["url-shortener", "chat-app", "news-feed", "photo-sharing"]);
  for (const p of PRESETS) {
    assert.equal(presetFor(p.inputs), p.id, p.id);
    const c = compute(p.inputs);
    assert.ok(c.results.peakQps > 0 && c.results.storageTotal > 0, p.id);
    assert.ok(p.note.length > 10, p.id + " note");
  }
  const tweaked = { ...presetById("chat-app").inputs, dau: 99000000 };
  assert.equal(presetFor(tweaked), "custom", "changing an input marks custom");
  /* Spot-check the URL shortener headline numbers. */
  const u = compute(presetById("url-shortener").inputs).results;
  assert.equal(u.writesDay, 100000000);
  assert.equal(u.readsDay, 10000000000);
  assert.ok(near(u.readQps, 115741, 0.001));
  assert.equal(u.storageDay, 5e10);
  assert.equal(u.cacheBytes, 1e10);
});

test("cleaning and clamping: zero, huge, junk never produce NaN", () => {
  assert.deepEqual(cleanInputs(null), DEFAULT_INPUTS);
  assert.deepEqual(cleanInputs("junk"), DEFAULT_INPUTS);
  const zero = compute({ dau: 0, writesPerUser: 0, readsPerWrite: 0, recordKB: 0,
    retentionYears: 0, replication: 0, peakFactor: 0, hotSharePct: 0 });
  assert.equal(zero.results.peakQps, 0);
  assert.equal(zero.results.servers, 0);
  assert.equal(zero.inputs.replication, 1, "replication floors at 1");
  assert.equal(zero.inputs.peakFactor, 1, "peak floors at 1");
  const huge = compute({ dau: 1e30, writesPerUser: 1e30, readsPerWrite: 1e30,
    recordKB: 1e30, retentionYears: 1e30, replication: 1e30,
    peakFactor: 1e30, hotSharePct: 1e30 });
  for (const [k, v] of Object.entries(huge.results))
    assert.ok(isFinite(v), k + " finite at clamped maximums");
  const junk = compute({ dau: "50", writesPerUser: NaN, readsPerWrite: Infinity,
    recordKB: {}, retentionYears: -4, replication: "3", peakFactor: null,
    hotSharePct: 250 });
  assert.equal(junk.inputs.dau, 50, "numeric strings accepted");
  assert.equal(junk.inputs.writesPerUser, DEFAULT_INPUTS.writesPerUser);
  assert.equal(junk.inputs.retentionYears, 0);
  assert.equal(junk.inputs.hotSharePct, 100);
  for (const s of junk.sections) for (const r of s.rows)
    assert.ok(!/NaN|Infinity/.test(r.value), r.label);
  assert.equal(FIELDS.length, 8);
  assert.equal(FIELD_KEYS.length, 8);
});

test("formatting: counts, bytes, rates, magnitude", () => {
  assert.equal(fmtCount(0), "0");
  assert.equal(fmtCount(999), "999");
  assert.equal(fmtCount(1157), "1.16K");
  assert.equal(fmtCount(10000000), "10M");
  assert.equal(fmtCount(10000000000), "10B");
  assert.equal(fmtBytes(500), "500 B");
  assert.equal(fmtBytes(1500), "1.5 KB");
  assert.equal(fmtBytes(5e10), "50 GB");
  assert.equal(fmtBytes(2.19e15), "2.19 PB");
  assert.equal(fmtRate(57900000), "57.9 MB/s");
  assert.equal(fmtQps(115741), "116K QPS");
  assert.equal(fmtMagnitude(115741), "≈10⁵");
  assert.equal(fmtMagnitude(0), "0");
  assert.equal(fmtCount(NaN), "0");
  assert.equal(fmtBytes(Infinity), "0 B");
});

test("summary text: assumptions, workings, magnitude guidance", () => {
  const text = summaryText(presetById("url-shortener").inputs, "url-shortener");
  assert.match(text, /Napkin math — URL shortener preset/);
  assert.match(text, /Daily active users: 50M users\/day/);
  assert.match(text, /Average record size: 500 B\n/);
  assert.match(text, /86,400 seconds ≈ 10\^5/);
  assert.match(text, /Peak QPS: 351K QPS/);
  assert.match(text, /nearest power of ten/);
  assert.ok(!/NaN|Infinity/.test(text));
  assert.match(summaryText(DEFAULT_INPUTS, "custom"), /custom assumptions/);
});

test("share encoding round-trips; malformed payloads are null", () => {
  for (const p of PRESETS) {
    const encoded = encodeInputs(p.inputs);
    assert.ok(encoded && encoded.length <= 512, p.id);
    assert.deepEqual(decodeInputs(encoded), cleanInputs(p.inputs), p.id);
  }
  const fractional = { ...DEFAULT_INPUTS, writesPerUser: 0.2, peakFactor: 2.5 };
  assert.deepEqual(decodeInputs(encodeInputs(fractional)), cleanInputs(fractional));
  for (const bad of ["", "!!!", "a", "x".repeat(600), null, undefined, 42,
    Buffer.from('{"v":2,"i":[]}').toString("base64url"),
    Buffer.from('{"v":1,"i":[1,2]}').toString("base64url"),
    Buffer.from('{"v":1,"i":["a",1,1,1,1,1,1,1]}').toString("base64url"),
    Buffer.from("not json").toString("base64url")])
    assert.equal(decodeInputs(bad), null, JSON.stringify(bad));
});

test("storage: napkin assumptions additive, exported and imported", () => {
  const legacy = normalizeState({ v: 3, done: {}, quiz: {}, exams: {} }, [], "2026-12-21");
  assert.deepEqual(legacy.napkin.inputs, DEFAULT_INPUTS,
    "pre-R19 save loads with defaults");
  assert.equal(legacy.napkin.preset, "custom");
  assert.deepEqual(freshState().napkin.inputs, DEFAULT_INPUTS);
  /* A preset label that no longer matches its numbers is custom. */
  const lying = cleanNapkinState({ inputs: DEFAULT_INPUTS, preset: "chat-app" });
  assert.equal(lying.preset, "custom");
  const honest = cleanNapkinState(
    { inputs: presetById("chat-app").inputs, preset: "chat-app" });
  assert.equal(honest.preset, "chat-app");

  const store = new Map();
  const fake = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v))
  };
  const state = freshState();
  state.napkin = { inputs: presetById("photo-sharing").inputs, preset: "photo-sharing" };
  store.set("boxes-and-arrows-v3", JSON.stringify(state));
  const exported = exportState(fake, []);
  assert.match(exported, /photo-sharing/, "export carries napkin assumptions");
  const store2 = new Map();
  const fake2 = {
    getItem: (k) => (store2.has(k) ? store2.get(k) : null),
    setItem: (k, v) => store2.set(k, String(v))
  };
  const imported = importState(fake2, exported, [], "2026-12-21");
  assert.ok(imported.ok);
  assert.equal(imported.state.napkin.preset, "photo-sharing");
  assert.equal(imported.state.napkin.inputs.recordKB, 2000);
  const oldExport = JSON.stringify({ app: "boxes-and-arrows", version: 3,
    state: { v: 3, done: {}, quiz: {}, exams: {}, studio: {} } });
  const importedOld = importState(fake2, oldExport, [], "2026-12-21");
  assert.ok(importedOld.ok);
  assert.deepEqual(importedOld.state.napkin.inputs, DEFAULT_INPUTS);
});

test("router: napkin route parses, builds, resolves unlocked, titles", () => {
  assert.deepEqual(parseRoute("#/napkin"), { name: "napkin" });
  assert.equal(buildRoute({ name: "napkin" }), "#/napkin");
  const payload = encodeInputs(presetById("news-feed").inputs);
  assert.deepEqual(parseRoute("#/napkin/" + payload),
    { name: "napkin", share: payload });
  assert.equal(buildRoute({ name: "napkin", share: payload }),
    "#/napkin/" + payload);
  assert.deepEqual(parseRoute("#/napkin/a/b"),
    { name: "unknown", raw: "#/napkin/a/b" });
  const ctx = { units: [], unitUnlocked: () => false, glossary: [], briefs: [],
    lessonTitle: () => null };
  assert.deepEqual(resolveRoute({ name: "napkin" }, ctx),
    { type: "napkin", share: undefined });
  assert.deepEqual(resolveRoute(parseRoute("#/napkin/" + payload), ctx),
    { type: "napkin", share: payload });
  assert.match(routeTitle({ type: "napkin" }), /Napkin math/);
});

test("wiring: home and canvas entries, live results, asset version", () => {
  assert.match(read("render/home.js"), /data-act="opennapkin"/);
  assert.match(read("render/home.js"), /Napkin math/);
  assert.match(read("render/canvas.js"), /data-act="opennapkin"/,
    "canvas self-check links to the calculator");
  assert.match(read("render/napkin.js"), /id="napkin-results"/);
  assert.match(read("napkin-run.js"), /napkinResultsHTML\(saved\.inputs\)/,
    "typing repaints results only");
  assert.match(read("app.js"), /openNapkin\(action\.share\)/);
  assert.match(read("interactions.js"), /data-napkin-slider/);
  assert.ok(read("app/layout.tsx").includes('const ASSET_VERSION = "r20-saved-fix"'));
  assert.ok(read("app/AppModule.tsx").includes('"/app.js?v=r20-saved-fix"'));
  assert.ok(read("index.html").includes("styles.css?v=r20-saved-fix"));
  assert.ok(!read("index.html").includes("r19-napkin"));
  assert.ok(read("CLAUDE.md").includes("r20-saved-fix"));
  for (const f of ["napkin.js", "napkin-run.js", "render/napkin.js", "router.js",
    "storage.js", "app.js", "interactions.js", "render/home.js",
    "render/canvas.js", "styles.css"])
    assert.equal(read("public/" + f), read(f), "public/" + f + " in sync");
});
