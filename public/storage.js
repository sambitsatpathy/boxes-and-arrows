/* Persistence for Boxes & Arrows. Pure helpers are exported for node:test;
   the browser passes localStorage explicitly from app.js (and can fall back to
   the global when called without an argument). All keys, the exams backfill and
   the __exam__ qk conventions are owned by the caller, never rewritten here. */
import { cleanSrs, seedFromQuiz } from "./srs.js";
import { cleanCanvasState } from "./canvas.js";
import { cleanNapkinState } from "./napkin.js";
import { cleanSavedState, emptySaved } from "./saved.js";
export const STORAGE_KEY = "boxes-and-arrows-v3";
export const THEME_KEY = "boxes-and-arrows-theme";
export const BACKUP_KEY = "boxes-and-arrows-v3.backup";
export const STATE_VERSION = 3;
const THEMES = ["auto", "light", "dark"];

function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function num(v, fallback) { return typeof v === "number" && isFinite(v) ? v : fallback; }
function str(v, fallback) { return typeof v === "string" ? v : fallback; }

export function freshState() {
  return { v: STATE_VERSION, done: {}, last: null, xp: 0, hearts: 5,
    streak: 0, lastDay: null, quiz: {}, exams: {}, srs: {}, studio: {},
    canvas: { designs: [], lastId: null }, napkin: cleanNapkinState(null),
    saved: emptySaved() };
}

/* Copy only well-shaped entries. A corrupted answer object would otherwise be
   truthy in quizHTML() but have no usable picked index, crashing a render. */
function cleanMap(v) {
  if (!isObj(v)) return {};
  const out = {};
  Object.keys(v).forEach((k) => {
    const e = v[k];
    if (!isObj(e) && typeof e !== "boolean") return;
    if (isObj(e) && !("picked" in e) && !("ok" in e) && !("passed" in e)) return;
    out[k] = e;
  });
  return out;
}

function cleanAnswers(v) {
  const out = {};
  Object.keys(cleanMap(v)).forEach((k) => {
    const e = v[k];
    if (typeof e === "boolean") { out[k] = { picked: -1, ok: !!e }; return; }
    const picked = num(e.picked, -1);
    if (picked < 0 || !isObj(e) || !("ok" in e)) return;
    out[k] = { picked: Math.floor(picked), ok: !!e.ok };
  });
  return out;
}


/* Design studio runs (R8). Additive field, so STATE_VERSION stays 3. Only well-shaped,
   bounded values survive; there is no free text anywhere in a run, only ids, small
   integers, numbers and flags. */
const STUDIO_STAGES = ["requirements", "numbers", "boxes", "bottleneck", "tradeoffs", "failure", "compare"];
function sid(v) { return typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v) ? v : null; }
function sidList(v, max) {
  return Array.isArray(v) ? v.map(sid).filter((x) => x !== null).slice(0, max) : [];
}
export function cleanStudio(v) {
  const out = {};
  if (!isObj(v)) return out;
  Object.keys(v).slice(0, 40).forEach((id) => {
    const r = v[id];
    if (!sid(id) || !isObj(r)) return;
    const a = isObj(r.a) ? r.a : {}, run = { stage: 0, a: {}, c: {}, reflect: [], done: r.done === true };
    run.stage = Math.max(0, Math.min(STUDIO_STAGES.length - 1, Math.floor(num(r.stage, 0))));
    if (Array.isArray(a.requirements)) run.a.requirements = sidList(a.requirements, 6);
    if (isObj(a.numbers)) {
      run.a.numbers = {};
      Object.keys(a.numbers).slice(0, 12).forEach((k) => {
        const n = a.numbers[k];
        if (sid(k) && typeof n === "number" && isFinite(n) && n > 0 && n < 1e15) run.a.numbers[k] = n;
      });
    }
    if (isObj(a.boxes)) {
      const links = Array.isArray(a.boxes.links) ? a.boxes.links : [];
      run.a.boxes = {
        nodes: sidList(a.boxes.nodes, 24),
        links: links.map((l) => (Array.isArray(l) && sid(l[0]) && sid(l[1]) ? [l[0], l[1]] : null))
          .filter((l) => l !== null).slice(0, 60)
      };
    }
    ["bottleneck", "tradeoffs", "failure"].forEach((k) => {
      const n = a[k];
      if (typeof n === "number" && isFinite(n) && n >= 0 && n < 8) run.a[k] = Math.floor(n);
    });
    if (isObj(r.c)) STUDIO_STAGES.forEach((k) => { if (r.c[k] === true) run.c[k] = true; });
    if (isObj(r.checks)) {
      run.checks = {};
      STUDIO_STAGES.forEach((k) => {
        if (Array.isArray(r.checks[k])) run.checks[k] = r.checks[k].slice(0, 8).map((x) => x === true);
      });
    }
    if (Array.isArray(r.reflect)) run.reflect = r.reflect.slice(0, 6).map((x) => x === true);
    out[id] = run;
  });
  return out;
}

/* Conservative validation: known fields are repaired independently, unknown
   fields are dropped rather than trusted. A future version is never silently
   downgraded — loadState() keeps the raw string in the backup for recovery. */
export function normalizeState(raw, units, today) {
  const o = freshState();
  if (!isObj(raw) || (raw.v !== undefined && raw.v !== STATE_VERSION)) return o;
  o.done = cleanMap(raw.done);
  o.quiz = cleanAnswers(raw.quiz);
  o.exams = cleanMap(raw.exams);
  /* Additive field, so STATE_VERSION stays 3. A save without it is migrated once from
     the answers it already holds; the raw value is in the backup written at load. */
  o.srs = raw.srs === undefined ? (today ? seedFromQuiz(o.quiz, today) : {}) : cleanSrs(raw.srs);
  o.studio = cleanStudio(raw.studio);
  /* Free canvas designs (R18): additive, so STATE_VERSION stays 3. A save
     from before R18 has no canvas field and loads with none; export and
     import carry designs with the rest of the state (the blank brief's
     one-liner stays in its own key, outside the export, as before). */
  o.canvas = cleanCanvasState(raw.canvas);
  /* Napkin-math assumptions (R19): additive, so STATE_VERSION stays 3.
     A save from before R19 loads with the defaults; export and import
     carry the last-used assumptions with the rest of the state. */
  o.napkin = cleanNapkinState(raw.napkin);
  /* Bookmarks and lesson notes (R20): additive, so STATE_VERSION stays 3.
     Entries for lessons the course no longer has are dropped when the
     unit list is known; export and import carry them with the state. */
  var validIds = Array.isArray(units)
    ? units.flatMap((u) => (u.lessons || []).map((l) => l.id)) : null;
  o.saved = cleanSavedState(raw.saved, validIds);
  o.last = str(raw.last, null);
  o.lastDay = str(raw.lastDay, null);
  o.xp = num(raw.xp, 0);
  o.hearts = Math.max(0, Math.min(5, num(raw.hearts, 5)));
  o.streak = Math.max(0, num(raw.streak, 0));
  if (Array.isArray(units)) backfillExams(o, units);
  return o;
}

/* Never override a recorded attempt (pass or fail). Two cases migrate to a pass:
   1. every lesson of the unit is complete (original rule), and
   2. a LATER unit already has a pass or a completed lesson. Reordering units (R7) can
      put a unit with no record in front of progress the learner legitimately made, and
      nobody should be locked out of what they had already reached. */
export function backfillExams(state, units) {
  if (!state.exams) state.exams = {};
  const list = units || [];
  const done = state.done || {};
  const progressed = list.map((u) => (state.exams[u.id] && state.exams[u.id].passed === true) ||
    u.lessons.some((l) => !!done[l.id]));
  let later = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const u = list[i];
    if (!state.exams[u.id] && (later || u.lessons.every((l) => !!done[l.id])))
      state.exams[u.id] = { passed: true, migrated: true };
    if (progressed[i]) later = true;
  }
  return state;
}

export function getStorage(arg) {
  if (arg) return arg;
  return (typeof localStorage !== "undefined") ? localStorage : null;
}

/* The backup is committed before parsing or validation: the current boot path
   saves immediately, so an unreadable value would be lost without this. */
export function loadState(storage, units, today) {
  const s = getStorage(storage);
  let raw = null;
  try { raw = s && s.getItem(STORAGE_KEY); } catch (e) { /* private mode */ }
  if (raw) {
    try { if (s) s.setItem(BACKUP_KEY, raw); } catch (e) { /* best effort */ }
  }
  let parsed = null;
  try { if (raw) parsed = JSON.parse(raw); } catch (e) { parsed = null; }
  return normalizeState(parsed, units, today);
}

export function saveState(storage, state) {
  const s = getStorage(storage);
  try { if (s) s.setItem(STORAGE_KEY, JSON.stringify({ ...state, v: STATE_VERSION })); }
  catch (e) { /* quota / private mode: the in-memory state still works */ }
}

export function loadTheme(storage) {
  const s = getStorage(storage);
  let t = "auto";
  try { t = (s && s.getItem(THEME_KEY)) || "auto"; } catch (e) { /* ignore */ }
  return THEMES.indexOf(t) >= 0 ? t : "auto";
}
export function saveTheme(storage, theme) {
  const s = getStorage(storage);
  const t = THEMES.indexOf(theme) >= 0 ? theme : "auto";
  try { if (s) s.setItem(THEME_KEY, t); } catch (e) { /* ignore */ }
  return t;
}

/* Export/import are plain localStorage JSON — no backend, accounts, IndexedDB
   or encryption. Confirmation is the caller's job (window.confirm). */
export function exportState(storage, units) {
  const s = getStorage(storage);
  let raw = null;
  try { raw = s && s.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  const parsed = loadState(s, units);
  return JSON.stringify({ app: "boxes-and-arrows", version: STATE_VERSION,
    exportedAt: new Date().toISOString(), state: parsed,
    theme: loadTheme(s), raw }, null, 2);
}

export function importState(storage, text, units, today) {
  let data;
  try { data = JSON.parse(text); } catch (e) { return { ok: false, error: "Not a valid JSON file." }; }
  if (!isObj(data) || data.app !== "boxes-and-arrows" || !isObj(data.state) ||
      (data.version !== undefined && data.version > STATE_VERSION))
    return { ok: false, error: "This is not a Boxes & Arrows progress export." };
  const s = getStorage(storage);
  let previous = null;
  try { previous = s && s.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
  /* Keep the state being replaced recoverable, just like a corrupt boot. */
  if (previous) { try { if (s) s.setItem(BACKUP_KEY, previous); } catch (e) { /* ignore */ } }
  const state = normalizeState(data.state, units, today);
  saveState(s, state);
  saveTheme(s, data.theme);
  return { ok: true, state };
}
