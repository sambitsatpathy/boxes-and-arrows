/* Course data is loaded as classic globals before this module runs. All shared,
   mutable app state lives here so render/ and app.js only pass references around. */
import {loadState, saveState, loadTheme} from "./storage.js";
import {pickReview, dueCount as srsDue} from "./srs.js";

export const UNITS = COURSE_UNITS;
export const LESSONS = COURSE_LESSONS;
export const BANK = (typeof QUIZ_BANK !== "undefined") ? QUIZ_BANK : {};
export const REVIEW_N = 10;
export const FLAT = [];
UNITS.forEach(function(u, ui) {
  u.lessons.forEach(function(l, li) { FLAT.push({ id: l.id, ui: ui, li: li }); });
});

/* loadState() writes the raw backup before validating and performs the exams
   backfill (migrated:true for fully-done units). saveState() writes the version
   tag. Both keep boxes-and-arrows-v3 and the __exam__ qk conventions intact. */
export const S = loadState(null, UNITS, dayKey());
saveState(null, S);
export function save() { saveState(null, S); }

/* Values that are reassigned during a session. Modules import this object, never
   a destructured snapshot, so they always see the current view/lesson/step. */
export const session = {
  view: "home", curId: null, curUi: 0, step: 0,
  reviewState: null, reviewLesson: null, examLesson: null,
  lastResult: null, predicted: {}, notice: "", theme: loadTheme(null), resumeRow: null,
  termPop: null, findQuery: "", findTerm: null, route: "#/"
};

/* ---------- gamification ---------- */
export function hearts() { return (S.hearts == null ? 5 : S.hearts); }
export function xp() { return S.xp || 0; }
export function dayKey(d) {
  d = d || new Date();
  return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}
export function bumpStreak() {
  var t = dayKey();
  if (S.lastDay === t) return;
  var y = dayKey(new Date(Date.now() - 86400000));
  S.streak = (S.lastDay === y) ? (S.streak || 0) + 1 : 1;
  S.lastDay = t; save();
}
export function addXp(n) { S.xp = (S.xp || 0) + n; save(); }
export function loseHeart() { S.hearts = Math.max(0, hearts() - 1); save(); }
export function gainHeart() { S.hearts = Math.min(5, hearts() + 1); save(); }

/* ---------- question goals (R5) ---------- */
/* The lesson goal a question is tagged to, or null. qk may be an exam key (__exam__<unit>::<lesson>#<i>). */
export function goalFor(qk) {
  var k = String(qk || ""), c = k.indexOf("::"); if (c >= 0) k = k.slice(c + 2);
  var h = k.lastIndexOf("#"); if (h < 0) return null;
  var id = k.slice(0, h), i = +k.slice(h + 1), L = LESSONS[id], bank = (typeof QUIZ_BANK !== "undefined") ? QUIZ_BANK[id] : null;
  var q = bank && bank[i];
  if (!L || !q || q.goal == null || !L.goals || !L.goals[q.goal]) return null;
  return { text: L.goals[q.goal].text, step: L.goals[q.goal].step, lessonId: id, lessonTitle: L.title };
}

/* ---------- spaced review ---------- */
/* Questions the learner can be asked: those of finished lessons, plus any already boxed
   (a lesson can be left half done after answering). Keyed like S.quiz: lessonId#i.
   Pure pool builder so tests can drive it: flat/lessons/bank are the course index,
   done/srs the learner's records, isUnlocked(ui) the gating predicate. */
export function reviewPool(flat, lessons, bank, done, srs, isUnlocked) {
  function collect(want) {
    var out = [], seen = {};
    flat.forEach(function(f) {
      var L = lessons[f.id]; if (!L) return;
      L.steps.forEach(function(st) {
        if (!st.quiz || seen[st.qk] || !want(f, st)) return;
        seen[st.qk] = 1; out.push({ qk: st.qk, st: st });
      });
    });
    return out;
  }
  var out = collect(function(f, st) { return done[f.id] || (srs && srs[st.qk]); });
  /* Held-out questions have no lesson step; once an exam has boxed one, Review can ask it too. */
  flat.forEach(function(f) {
    (bank[f.id] || []).forEach(function(q, i) {
      var k = f.id + "#" + i;
      if (q.held && srs && srs[k]) out.push({ qk: k, st: { quiz: q } });
    });
  });
  if (out.length) return out;
  /* A brand-new learner still gets a round (and can refill hearts), but only from
     lessons they can actually open: unlocked units, never the whole course. */
  return collect(function(f) { return isUnlocked(f.ui); });
}
export function reviewItems() {
  return reviewPool(FLAT, LESSONS, BANK, S.done, S.srs, unitUnlocked);
}
/* A brand-new learner (nothing finished, nothing boxed) has nothing "due"; Review still works for them. */
export function reviewDue() {
  if (!doneCount() && !Object.keys(S.srs || {}).length) return 0;
  return srsDue(reviewItems(), S.srs || {}, dayKey());
}
export function reviewPlan(n) { return pickReview(reviewItems(), S.srs || {}, dayKey(), n); }

/* ---------- course index / gating ---------- */
export function byId(id) {
  return LESSONS[id] || (id === "__review__" ? session.reviewLesson :
    (id.indexOf("__exam__") === 0 ? session.examLesson : null));
}
export function unitOf(ui) { return UNITS[ui]; }
export function doneCount() { return Object.keys(S.done).length; }
export function unitDone(ui) {
  var u = UNITS[ui]; if (!u) return false;
  return u.lessons.every(function(l) { return S.done[l.id]; });
}
export function unitExamPassed(ui) {
  var u = UNITS[ui]; if (!u) return false;
  return !!(S.exams && S.exams[u.id] && S.exams[u.id].passed);
}
export function unitUnlocked(ui) { return ui === 0 || unitExamPassed(ui - 1); }
export function firstLockedUnit() {
  for (var i = 0; i < UNITS.length; i++) { if (!unitUnlocked(i)) return i; }
  return -1;
}
export function nextLesson() {
  for (var i = 0; i < FLAT.length; i++) {
    var f = FLAT[i];
    var rec = S.exams && S.exams[UNITS[f.ui].id];
    if (!S.done[f.id] && unitUnlocked(f.ui) && !(rec && rec.placed)) return f;
  }
  return null;
}
/* Every bank question in the unit. Questions already answered correctly inline
   are dropped, but never below 2 so a thin bank still demands a real pass. */
export const EXAM_MIN = 8;
/* R6: a unit's exam is drawn from its held-out questions (never shown inline). With 8 or more
   it uses only those; with fewer it tops up from the inline questions the learner has not
   already answered correctly; with none it keeps the original behaviour (all inline questions). */
export function examPool(ui) {
  var uid = UNITS[ui].id, held = [], full = [], filtered = [];
  UNITS[ui].lessons.forEach(function(l) {
    var qs = BANK[l.id] || [];
    qs.forEach(function(q, i) {
      var p = { qk: "__exam__" + uid + "::" + l.id + "#" + i,
        srcQk: l.id + "#" + i, quiz: q };
      if (q.held) { held.push(p); return; }
      full.push(p);
      var a = S.quiz[p.srcQk];
      if (!(a && a.ok)) filtered.push(p);
    });
  });
  var inline = filtered.length >= 2 ? filtered : full;
  shuffle(inline);
  var pick;
  if (!held.length) pick = inline;
  else if (held.length >= EXAM_MIN) pick = held;
  else pick = held.concat(inline.slice(0, EXAM_MIN - held.length));
  if (pick.length < 2) pick = held.concat(inline);
  return shuffle(pick);
}
function shuffle(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1)), t = a[i];
    a[i] = a[j]; a[j] = t;
  }
  return a;
}
export function examCount(ui) { return examPool(ui).length; }
export function lessonUnit(id) {
  for (var i = 0; i < UNITS.length; i++) {
    if (UNITS[i].lessons.some(function(l) { return l.id === id; })) return i;
  }
  return -1;
}
export function resumeTarget() {
  if (S.last && LESSONS[S.last]) {
    var ui = lessonUnit(S.last);
    if (ui >= 0 && unitUnlocked(ui)) return S.last;
  }
  var n = nextLesson();
  return n ? n.id : null;
}