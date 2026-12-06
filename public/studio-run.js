/* Design studio actions (R8): every state change for a run lives here; render/studio.js
   only draws. A committed stage is read-only, so a run can only move forward by checking. */
import {S, UNITS, session, save, byId, addXp, bumpStreak, unitExamPassed} from "./state.js";
import {STAGES, STUDIO_XP, NOTE_KEY, NOTE_MIN, cleanNote, emptyRun, isChoice, parseNum, toggleRank, toggleNode, toggleLink, canCommit} from "./studio.js";
import {briefById, currentRun, renderStudio} from "./render/studio.js";
import {renderHome} from "./render/home.js";
import {choiceOrder} from "./util.js";

export function studioUnlocked(b) {
  if (b.blank) {
    var ui = UNITS.findIndex(function(u) { return u.id === b.afterUnit; });
    return ui >= 0 && unitExamPassed(ui);
  }
  return !!S.done[b.after];
}

function readNote() { try { return cleanNote(localStorage.getItem(NOTE_KEY)); } catch (e) { return ""; } }
function writeNote(t) { try { localStorage.setItem(NOTE_KEY, t); } catch (e) { /* the session copy still works */ } }

/* Typing the one-liner: keep the draft and the Next button in step, never re-render. */
export function studioNote(value) {
  session.studioNote = cleanNote(value);
  writeNote(session.studioNote);
  var btn = document.querySelector('[data-act="studio"][data-op="next"]');
  if (btn) btn.disabled = session.studioNote.length < NOTE_MIN;
}

function blankOp(b, run, op, v) {
  var sid = stageId(run);
  if (op === "check" && sid !== "compare") {
    var i = +v, items = b.stages[sid].items;
    if (!(i >= 0 && i < items.length)) return;
    run.checks = run.checks || {};
    var t = (run.checks[sid] || []).slice();
    for (var k = 0; k < items.length; k++) t[k] = !!t[k];
    t[i] = !t[i]; run.checks[sid] = t;
  } else if (op === "next") {
    if (run.stage >= STAGES.length - 1) return;
    if (run.stage === 0 && (session.studioNote || "").length < NOTE_MIN) return;
    run.c[sid] = true; run.stage++;
  } else if (op === "prev") {
    if (run.stage === 0) return;
    run.stage--;
  } else if (op === "reflect") {
    var r = +v;
    if (!(r >= 0 && r < b.reflect.length)) return;
    run.reflect = run.reflect || [];
    for (var j = 0; j < b.reflect.length; j++) run.reflect[j] = !!run.reflect[j];
    run.reflect[r] = !run.reflect[r];
  } else if (op === "restart") {
    S.studio[b.id] = Object.assign(emptyRun(), {done: !!run.done});
  } else if (op === "finish") {
    if (sid !== "compare") return;
    if (!run.done) {
      run.done = true; addXp(STUDIO_XP); bumpStreak();
      session.notice = "Design studio complete: +" + STUDIO_XP + " XP.";
    }
    save(); session.focusIntent = "main"; renderHome({resume: true}); return;
  } else return;
  save();
  renderStudio();
}

export function openStudio(id) {
  var b = briefById(id);
  if (!b) return;
  if (!studioUnlocked(b)) {
    session.notice = b.blank ? "Pass the Whole Systems section exam to open this brief."
      : "Finish the lesson “" + (byId(b.after) ? byId(b.after).title : b.after) + "” to open this brief.";
    session.focusIntent = "notice"; renderHome(); return;
  }
  if (!S.studio[id]) S.studio[id] = emptyRun();
  session.studioNote = b.blank ? readNote() : "";
  session.studioId = id; session.studioDraft = {}; session.studioFrom = null; session.notice = "";
  session.view = "studio";
  save();
  renderStudio();
}

function stageId(run) { return STAGES[run.stage]; }

export function studioInput(id, value) {
  var b = briefById(session.studioId), run = currentRun();
  if (!b || !run || stageId(run) !== "numbers" || run.c.numbers) return;
  session.studioDraft = session.studioDraft || {};
  session.studioDraft[id] = value;
  var btn = document.querySelector('[data-act="studio"][data-op="commit"]');
  if (btn) btn.disabled = !canCommit(b, "numbers", run, session.studioDraft);
}

export function studioOp(op, v) {
  var b = briefById(session.studioId), run = currentRun();
  if (!b || !run) return;
  if (b.blank) { blankOp(b, run, op, v); return; }
  var sid = stageId(run), a = run.a, locked = !!run.c[sid];
  if (op === "rank" && sid === "requirements" && !locked) {
    a.requirements = toggleRank(a.requirements, v);
  } else if (op === "node" && sid === "boxes" && !locked) {
    a.boxes = toggleNode(a.boxes, v);
    if (session.studioFrom && a.boxes.nodes.indexOf(session.studioFrom) < 0) session.studioFrom = null;
  } else if (op === "link" && sid === "boxes" && !locked) {
    if (!session.studioFrom) session.studioFrom = v;
    else if (session.studioFrom === v) session.studioFrom = null;
    else { a.boxes = toggleLink(a.boxes, session.studioFrom, v); session.studioFrom = null; }
  } else if (op === "unlink" && sid === "boxes" && !locked) {
    var p = String(v).split(">");
    a.boxes = toggleLink(a.boxes, p[0], p[1]);
  } else if (op === "commit" && !locked && !isChoice(sid) && sid !== "compare") {
    if (!canCommit(b, sid, run, session.studioDraft)) return;
    if (sid === "numbers") {
      a.numbers = {};
      b.stages.numbers.fields.forEach(function(f) { a.numbers[f.id] = parseNum(session.studioDraft[f.id]); });
    }
    run.c[sid] = true; session.focusIntent = "feedback";
  } else if (op === "choice" && isChoice(sid) && !locked) {
    var i = +v;
    if (!(i >= 0 && i < b.stages[sid].choices.length)) return;
    a[sid] = i; run.c[sid] = true; session.focusIntent = "feedback";
  } else if (op === "next") {
    if (!run.c[sid] || run.stage >= STAGES.length - 1) return;
    run.stage++; session.studioFrom = null; session.studioDraft = {};
  } else if (op === "prev") {
    if (run.stage === 0) return;
    run.stage--; session.studioFrom = null;
  } else if (op === "reflect") {
    var r = +v;
    if (!(r >= 0 && r < b.reflect.length)) return;
    run.reflect = run.reflect || [];
    for (var k = 0; k < b.reflect.length; k++) run.reflect[k] = !!run.reflect[k];
    run.reflect[r] = !run.reflect[r];
  } else if (op === "restart") {
    S.studio[b.id] = Object.assign(emptyRun(), {done: !!run.done});
    session.studioDraft = {}; session.studioFrom = null;
  } else if (op === "finish") {
    if (sid !== "compare") return;
    if (!run.done) {
      run.done = true; addXp(STUDIO_XP); bumpStreak();
      session.notice = "Design studio complete: +" + STUDIO_XP + " XP.";
    }
    save(); session.focusIntent = "main"; renderHome({resume: true}); return;
  } else return;
  save();
  renderStudio();
}

/* Digits 1-4 answer a pending choice stage, in the DISPLAYED order. */
export function studioKey(n) {
  var b = briefById(session.studioId), run = currentRun();
  if (!b || !run) return;
  var sid = stageId(run);
  if (!isChoice(sid) || run.c[sid]) return;
  var i = choiceOrder(b.stages[sid])[n - 1];
  if (i != null) studioOp("choice", String(i));
}
