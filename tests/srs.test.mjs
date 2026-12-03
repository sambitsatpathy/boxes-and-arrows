import test from "node:test";
import assert from "node:assert/strict";
import {addDays, baseQk, record, seedFromQuiz, pickReview, dueCount, cleanSrs, INTERVALS} from "../srs.js";
import {normalizeState, freshState} from "../storage.js";

const T = "2026-12-03";

test("addDays crosses month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-02-27", 3), "2026-03-02");
});

test("baseQk maps exam keys to their source question and ignores review keys", () => {
  assert.equal(baseQk("dns#2"), "dns#2");
  assert.equal(baseQk("__exam__u1::dns#2"), "dns#2");
  assert.equal(baseQk("__review__#1"), null);
});

test("a right answer climbs a box and waits longer; a miss drops to box 0 due today", () => {
  const s = {};
  record(s, "a#0", true, T);
  assert.deepEqual(s["a#0"], { box: 1, due: addDays(T, INTERVALS[1]) });
  record(s, "a#0", true, addDays(T, 1));
  assert.equal(s["a#0"].box, 2);
  record(s, "a#0", false, addDays(T, 4));
  assert.deepEqual(s["a#0"], { box: 0, due: addDays(T, 4), miss: true });
});

test("an early right answer does not climb; box is capped at 5", () => {
  const s = { "a#0": { box: 2, due: addDays(T, 3) } };
  record(s, "a#0", true, T);
  assert.equal(s["a#0"].box, 2);
  s["b#0"] = { box: 5, due: T };
  record(s, "b#0", true, T);
  assert.deepEqual(s["b#0"], { box: 5, due: addDays(T, 30) });
});

test("pickReview puts misses first, then overdue, then unseen; early practice when none due", () => {
  const items = ["m#0", "old#0", "new#0", "later#0"].map((qk) => ({ qk }));
  const srs = {
    "m#0": { box: 0, due: T, miss: true },
    "old#0": { box: 2, due: addDays(T, -5) },
    "later#0": { box: 3, due: addDays(T, 7) },
  };
  const r = pickReview(items, srs, T, 10);
  assert.deepEqual(r.picks.map((p) => p.qk), ["m#0", "old#0", "new#0"]);
  assert.equal(r.early, false);
  assert.equal(dueCount(items, srs, T), 3);
  const none = pickReview([{ qk: "later#0" }], srs, T, 10);
  assert.equal(none.early, true);
  assert.equal(none.picks.length, 1);
});

test("migration seeds boxes once from stored answers, and never overwrites an existing srs", () => {
  const quiz = { "a#0": { picked: 0, ok: true }, "b#1": { picked: 1, ok: false },
    "__exam__u1::a#0": { picked: 2, ok: false } };
  const old = normalizeState({ v: 3, quiz }, [], T);
  assert.equal(old.srs["b#1"].miss, true);
  assert.equal(old.srs["a#0"].miss, true, "a wrong exam answer wins over a right inline one");
  const had = normalizeState({ v: 3, quiz, srs: { "a#0": { box: 3, due: "2027-01-01" } } }, [], T);
  assert.deepEqual(Object.keys(had.srs), ["a#0"]);
  assert.equal(freshState().srs && typeof freshState().srs, "object");
});

test("cleanSrs drops malformed entries and clamps boxes", () => {
  const c = cleanSrs({ ok: { box: 9, due: T }, bad: { box: 1, due: "tomorrow" }, nul: null });
  assert.deepEqual(c, { ok: { box: 5, due: T } });
});
