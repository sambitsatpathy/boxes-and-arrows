/* Spaced review (Leitner boxes). Pure functions, no DOM and no globals, so node:test
   can load them. Dates are local "YYYY-MM-DD" strings passed in by the caller.
   srs = { "<lessonId>#<i>": {box:0..5, due:"YYYY-MM-DD", miss?:true} }
   box 0 = missed (due now); each correct answer moves up one box and waits longer. */
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MAX_BOX = 5;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function pad(n) { return ("0" + n).slice(-2); }
export function addDays(key, n) {
  const p = key.split("-");
  const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
}

/* Exam answers are stored as __exam__<unit>::<lesson>#<i>; they count for the source
   question. Anything else starting "__" (review lesson) has no source. */
export function baseQk(qk) {
  if (typeof qk !== "string") return null;
  if (qk.indexOf("__exam__") === 0) { const i = qk.indexOf("::"); return i < 0 ? null : qk.slice(i + 2); }
  return qk.indexOf("__") === 0 ? null : qk;
}

export function cleanSrs(v) {
  const out = {};
  if (!v || typeof v !== "object" || Array.isArray(v)) return out;
  Object.keys(v).forEach((k) => {
    const e = v[k];
    if (!e || typeof e !== "object" || !DAY.test(e.due) || !isFinite(e.box)) return;
    const box = Math.max(0, Math.min(MAX_BOX, Math.floor(e.box)));
    out[k] = e.miss ? { box: box, due: e.due, miss: true } : { box: box, due: e.due };
  });
  return out;
}

/* One-off migration for saves made before boxes existed: derive them from the
   inline and exam answers already stored. Correct answers come back tomorrow,
   wrong ones are due now and flagged as misses. A wrong answer wins over a right one. */
export function seedFromQuiz(quiz, today) {
  const srs = {};
  Object.keys(quiz || {}).forEach((k) => {
    const b = baseQk(k), a = quiz[k];
    if (!b || !a) return;
    if (!a.ok) srs[b] = { box: 0, due: today, miss: true };
    else if (!srs[b]) srs[b] = { box: 1, due: addDays(today, 1) };
  });
  return srs;
}

/* Record one answer. A right answer given before the due date (early practice) does
   not climb a box; a wrong answer always drops to box 0, due today. */
export function record(srs, qk, ok, today) {
  const b = baseQk(qk);
  if (!b) return;
  const e = srs[b];
  if (!ok) { srs[b] = { box: 0, due: today, miss: true }; return; }
  if (e && e.due > today) return;
  const box = Math.min(MAX_BOX, (e ? e.box : 0) + 1);
  srs[b] = { box: box, due: addDays(today, INTERVALS[box]) };
}

/* items: [{qk,...}] of questions the learner can be asked (finished lessons plus
   anything already boxed). Returns {picks, due, early}: misses first, then the
   most overdue, then unseen ones. With nothing due, the soonest-due are offered
   early so Review still works (it also refills hearts). */
export function pickReview(items, srs, today, n) {
  const rows = items.map((it) => {
    const e = srs[it.qk];
    return { it: it, miss: !!(e && e.miss), due: e ? e.due : today, box: e ? e.box : 0, seen: !!e };
  });
  const cmp = (a, b) => (b.miss - a.miss) || (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) ||
    (a.box - b.box) || (a.it.qk < b.it.qk ? -1 : 1);
  const due = rows.filter((r) => r.due <= today).sort(cmp);
  if (due.length) return { picks: due.slice(0, n).map((r) => r.it), due: due.length, early: false };
  const soon = rows.sort(cmp);
  return { picks: soon.slice(0, n).map((r) => r.it), due: 0, early: true };
}
export function dueCount(items, srs, today) {
  return items.filter((it) => { const e = srs[it.qk]; return !e || e.due <= today; }).length;
}
