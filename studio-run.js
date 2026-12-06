/* Design studio actions (R8): every state change for a run lives here; render/studio.js
   only draws. A committed stage is read-only, so a run can only move forward by checking. */
import {S, session, save, byId, addXp, bumpStreak} from "./state.js";
import {STAGES, STUDIO_XP, emptyRun, isChoice, parseNum, toggleRank, toggleNode, toggleLink, canCommit} from "./studio.js";
import {briefById, currentRun, renderStudio} from "./render/studio.js";
import {renderHome} from "./render/home.js";
import {choiceOrder} from "./util.js";

export function studioUnlocked(b) { return !!S.done[b.after]; }

export function openStudio(id) {
  var b = briefById(id);
  if (!b) return;
  if (!studioUnlocked(b)) {
    session.notice = "Finish the lesson “" + (byId(b.after) ? byId(b.after).title : b.after) + "” to open this brief.";
    session.focusIntent = "notice"; renderHome(); return;
  }
  if (!S.studio[id]) S.studio[id] = emptyRun();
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
