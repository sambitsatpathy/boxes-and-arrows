/* Design studio view (R8). HTML strings only; all state changes live in studio-run.js. */
import {S, session, byId} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {diagramSVG} from "../diagram.js";
import {choiceOrder} from "../util.js";
import {STAGES, STAGE_LABEL, RANK_N, NUMBER_FACTOR, isChoice, parseNum, scoreRank, scoreNumbers,
  scoreBoxes, scoreChoice, buildScene, canCommit, stageScore, runSummary, blankSummary, NOTE_MIN, NOTE_MAX} from "../studio.js";

export function briefById(id) {
  if (id === "blank" && typeof STUDIO_BLANK !== "undefined") return STUDIO_BLANK;
  var list = (typeof STUDIO_BRIEFS !== "undefined") ? STUDIO_BRIEFS : [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
export function currentRun() {
  var b = briefById(session.studioId);
  return b ? S.studio[b.id] : null;
}
function act(op, v) {
  return 'data-act="studio" data-op="' + op + '"' + (v !== undefined ? ' data-v="' + esc(v) + '"' : "");
}
function fmt(n) { return n >= 1000 ? Math.round(n).toLocaleString("en-US") : String(Math.round(n * 100) / 100); }
function mark(ok) { return '<span class="st-mark ' + (ok ? "ok" : "no") + '" aria-hidden="true">' + (ok ? "✓" : "✕") + "</span>"; }

/* ---------- stage bodies ---------- */
function rankHTML(b, run, done) {
  var st = b.stages.requirements, chosen = run.a.requirements || [];
  var h = '<div class="q-opts st-rank">';
  st.options.forEach(function(o) {
    var pos = chosen.indexOf(o.id), on = pos >= 0;
    var cls = "q-opt st-opt" + (on ? " picked" : "");
    if (done) cls += (st.ref.indexOf(o.id) >= 0 ? " correct" : (on ? " wrong" : " dim"));
    h += '<button class="' + cls + '" ' + act("rank", o.id) + ' aria-pressed="' + on + '"' + (done ? " disabled" : "") + '>' +
      '<span class="q-key">' + (on ? pos + 1 : "") + '</span><span class="q-t">' + esc(o.label) + "</span></button>";
  });
  h += "</div>";
  if (!done) return h + '<div class="q-hint">Pick ' + RANK_N + ', most important first (' + chosen.length + " of " + RANK_N + ").</div>";
  var s = scoreRank(st, chosen);
  var body = "<ul class=\"st-list\">";
  st.ref.forEach(function(id) {
    var o = st.options.filter(function(x) { return x.id === id; })[0];
    body += "<li>" + mark(s.hit.indexOf(id) >= 0) + "<span><b>" + esc(o.label) + ".</b> " + esc(st.notes[id]) + "</span></li>";
  });
  s.extra.forEach(function(id) {
    var o = st.options.filter(function(x) { return x.id === id; })[0];
    body += "<li>" + mark(false) + "<span><b>" + esc(o.label) + " (your pick).</b> " + esc(st.notes[id]) + "</span></li>";
  });
  body += "</ul>";
  return h + feedback(s.hit.length === st.ref.length, s.hit.length + " of " + st.ref.length + " promises match the reference", body);
}
function numbersHTML(b, run, done) {
  var st = b.stages.numbers, vals = run.a.numbers || {}, draft = session.studioDraft || {};
  var h = '<div class="panelcard st-given"><h3>Given</h3><p>' + st.given.map(esc).join("<br>") + "</p></div>";
  h += '<div class="st-fields">';
  st.fields.forEach(function(f) {
    var v = done ? (vals[f.id] != null ? fmt(vals[f.id]) : "") : (draft[f.id] != null ? draft[f.id] : "");
    h += '<label class="st-field"><span>' + esc(f.label) + '</span><span class="st-inwrap"><input class="st-in" type="text" inputmode="decimal" autocomplete="off" ' +
      'data-num="' + esc(f.id) + '" value="' + esc(v) + '"' + (done ? " disabled" : "") + ' aria-label="' + esc(f.label) + '"><small>' + esc(f.unit) + "</small></span></label>";
  });
  h += "</div>";
  if (!done) return h + '<div class="q-hint">Numbers like 12000, 12,000 or 12k all work.</div>';
  var s = scoreNumbers(st, vals), body = '<ul class="st-list">';
  s.rows.forEach(function(r, i) {
    body += "<li>" + mark(r.ok) + "<span><b>" + esc(st.fields[i].label) + ":</b> you said " + fmt(r.value) + ", the reference says " + fmt(r.ref) +
      (r.ok ? (r.close ? " (close)." : " (within a factor of " + NUMBER_FACTOR + ").") : " (more than " + NUMBER_FACTOR + "× away).") +
      " " + esc(st.fields[i].work) + "</span></li>";
  });
  body += "</ul>";
  return h + feedback(s.hit === s.total, s.hit + " of " + s.total + " estimates within a factor of " + NUMBER_FACTOR, body);
}
function boxesHTML(b, run, done) {
  var st = b.stages.boxes, bx = run.a.boxes || {nodes: [], links: []};
  var nodes = bx.nodes || [], links = bx.links || [];
  var h = '<div class="st-palette" role="group" aria-label="Parts">';
  st.palette.forEach(function(p) {
    var on = nodes.indexOf(p.id) >= 0;
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("node", p.id) + ' aria-pressed="' + on + '"' + (done ? " disabled" : "") + ">" + esc(p.label) + "</button>";
  });
  h += "</div>";
  var scene = buildScene(b, bx);
  h += '<div class="diagram"><div class="dg-hd"><span class="ch">Your design</span></div>' + diagramSVG(scene, {step: 901, warn: false, title: "Your design"}) + "</div>";
  if (!done && nodes.length >= 2) {
    h += '<div class="st-arrows"><div class="st-sub">Arrows: tap one part, then another, to connect or disconnect them.</div><div class="st-palette" role="group" aria-label="Connect parts">';
    nodes.forEach(function(id) {
      var p = st.palette.filter(function(x) { return x.id === id; })[0];
      h += '<button class="st-chip' + (session.studioFrom === id ? " from" : "") + '" ' + act("link", id) + ' aria-pressed="' + (session.studioFrom === id) + '">' + esc(p.label) + "</button>";
    });
    h += "</div>";
    if (links.length) {
      h += '<ul class="st-list st-links">';
      links.forEach(function(l) {
        var a = st.palette.filter(function(x) { return x.id === l[0]; })[0], c = st.palette.filter(function(x) { return x.id === l[1]; })[0];
        h += "<li><span>" + esc(a.label) + " ↔ " + esc(c.label) + '</span><button class="st-x" ' + act("unlink", l[0] + ">" + l[1]) + ' aria-label="Remove arrow ' + esc(a.label) + " to " + esc(c.label) + '">✕</button></li>';
      });
      h += "</ul>";
    }
    h += "</div>";
  }
  if (!done) return h + '<div class="q-hint">Add the parts you need, then press Check.</div>';
  var s = scoreBoxes(st, bx), body = '<ul class="st-list">';
  body += "<li>" + mark(s.boxesHit === s.boxesTotal) + "<span><b>" + s.boxesHit + " of " + s.boxesTotal + " needed parts.</b></span></li>";
  s.missingBoxes.forEach(function(p) { body += "<li>" + mark(false) + "<span><b>Missing " + esc(p.label) + ".</b> " + esc(p.note) + "</span></li>"; });
  body += "<li>" + mark(s.linksHit === s.linksTotal) + "<span><b>" + s.linksHit + " of " + s.linksTotal + " needed arrows.</b></span></li>";
  s.missingLinks.forEach(function(l) { body += "<li>" + mark(false) + "<span>Missing arrow: " + esc(l.text) + ".</span></li>"; });
  s.extras.forEach(function(p) { body += "<li>" + mark(p.role === "ok") + "<span><b>" + esc(p.label) + (p.role === "ok" ? " (fine)." : " (not needed here).") + "</b> " + esc(p.note) + "</span></li>"; });
  s.extraLinks.forEach(function(l) { body += "<li>" + mark(false) + "<span>Extra arrow the reference does not draw: " + esc(l.text) + ".</span></li>"; });
  body += "</ul>";
  return h + feedback(s.boxesHit === s.boxesTotal && s.linksHit === s.linksTotal, (s.boxesHit + s.linksHit) + " of " + (s.boxesTotal + s.linksTotal) + " parts and arrows match", body);
}
function choiceHTML(b, stageId, run, done) {
  var st = b.stages[stageId], picked = run.a[stageId], has = picked != null;
  var h = '<div class="quiz"><div class="q-q">' + esc(st.q) + '</div><div class="q-opts">';
  choiceOrder(st).forEach(function(i, pos) {
    var c = st.choices[i], cls = "q-opt";
    if (has) { if (c.ok) cls += " correct"; else if (i === picked) cls += " wrong"; else cls += " dim"; }
    h += '<button class="' + cls + '" ' + act("choice", String(i)) + (has ? " disabled" : "") + '><span class="q-key">' + (pos + 1) + '</span><span class="q-t">' + esc(c.t) + "</span>" +
      (has && i === picked ? '<span class="q-mark">' + (c.ok ? "✓" : "✕") + "</span>" : "") + "</span></button>";
  });
  h += "</div>";
  if (!has) return h + '<div class="q-hint">Pick one to continue.</div></div>';
  var s = scoreChoice(st, picked), body = s.ok ? "<p>" + esc(s.right.why) + "</p>" :
    "<p><b>Your pick:</b> " + esc(s.picked.why) + "</p><p><b>The answer:</b> " + esc(s.right.why) + "</p>";
  return h + feedback(s.ok, s.ok ? "Right" : "Not quite, the answer is: " + s.right.t, body) + "</div>";
}
function feedback(good, head, body) {
  return '<div class="q-fb ' + (good ? "good" : "bad") + '" role="status" aria-live="polite"><div class="q-fb-h">' + esc(head) + "</div>" + body + "</div>";
}
function compareHTML(b, run) {
  var L = byId(b.after), scene = null;
  if (L) L.steps.forEach(function(st) { if (!scene && st.title === b.sceneTitle && st.scene) scene = st.scene; });
  var h = "";
  var total = runSummary(b, run);
  h += '<div class="st-score"><b>' + total.got + " / " + total.of + "</b><span>checks matched the reference across the six stages</span></div>";
  h += '<ul class="st-list st-stages">';
  STAGES.slice(0, 6).forEach(function(id) {
    var s = stageScore(b, id, run);
    h += "<li>" + mark(s.got === s.of) + "<span><b>" + esc(STAGE_LABEL[id]) + ":</b> " + s.got + " of " + s.of + "</span></li>";
  });
  h += "</ul>";
  if (scene) h += '<div class="diagram"><div class="dg-hd"><span class="ch">Reference design</span></div>' + diagramSVG(scene, {step: 902, warn: false, title: "Reference design"}) + "</div>";
  h += '<div class="diagram"><div class="dg-hd"><span class="ch">Your design</span></div>' + diagramSVG(buildScene(b, (run.a || {}).boxes), {step: 903, warn: false, title: "Your design"}) + "</div>";
  h += '<table class="compare"><thead><tr><th>Question</th><th>Decision</th><th>Because</th></tr></thead><tbody>';
  b.decisions.forEach(function(d) { h += "<tr><td>" + esc(d.q) + "</td><td>" + esc(d.d) + "</td><td>" + esc(d.b) + "</td></tr>"; });
  h += "</tbody></table>";
  h += '<div class="st-sub">Where did you differ? Tick what applies.</div><div class="st-palette" role="group" aria-label="Self check">';
  b.reflect.forEach(function(t, i) {
    var on = !!(run.reflect && run.reflect[i]);
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("reflect", String(i)) + ' aria-pressed="' + on + '">' + esc(t) + "</button>";
  });
  h += "</div>";
  return h + '<button class="btn ghost" ' + act("restart") + ">Start over</button>";
}

/* ---------- the view ---------- */
export function renderStudio() {
  mascotHide();
  var b = briefById(session.studioId), run = b ? S.studio[b.id] : null;
  if (!b || !run) { session.view = "home"; return false; }
  session.view = "studio";
  if (b.blank) return renderBlank(b, run);
  var stageId = STAGES[run.stage], n = STAGES.length, done = !!run.c[stageId];
  var st = b.stages[stageId];
  var title = stageId === "compare" ? "Compare with the reference" : st.title;
  var uc = "var(--u11)";
  var h = topBar() +
    '<div class="lhead" style="--uc:' + uc + '"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>' + esc(b.title) + "</b><span>Design studio</span></div>" +
      '<span class="stepcount">Stage ' + (run.stage + 1) + " / " + n + "</span>" +
    '</div><div class="wrap"><div class="ptrack"><i style="width:' + Math.round(run.stage / n * 100) + '%"></i></div></div></div>';
  h += noticeBar() + '<div class="wrap lbody" style="--uc:' + uc + '">';
  h += '<div class="chiprow"><span class="chip k-technique">' + ic("boxes") + "<span>" + esc(STAGE_LABEL[stageId]) + '</span></span><span class="chip">' + ic("route") + "<span>Stage " + (run.stage + 1) + " of " + n + "</span></span></div>";
  h += '<h1 class="ltitle">' + esc(title) + "</h1>";
  h += '<div class="st-brief-row">' + inlineMascot("think", "studio-nodo") + '<div class="lshort">' + esc(b.brief) + "</div></div>";
  if (st && st.prompt) h += '<div class="prose"><p>' + esc(st.prompt) + "</p></div>";
  if (stageId === "requirements") h += rankHTML(b, run, done);
  else if (stageId === "numbers") h += numbersHTML(b, run, done);
  else if (stageId === "boxes") h += boxesHTML(b, run, done);
  else if (isChoice(stageId)) h += choiceHTML(b, stageId, run, done);
  else h += compareHTML(b, run);
  h += "</div>";

  var last = stageId === "compare", manual = !isChoice(stageId) && !last && !done;
  var ready = manual ? canCommit(b, stageId, run, session.studioDraft) : true;
  var primary;
  if (last) primary = '<button class="btn good" ' + act("finish") + ">Finish " + ic("next") + "</button>";
  else if (manual) primary = '<button class="btn" ' + act("commit") + (ready ? "" : " disabled") + ">Check " + ic("next") + "</button>";
  else primary = '<button class="btn" ' + act("next") + (done ? "" : " disabled") + ">Next stage " + ic("next") + "</button>";
  h += '<div class="lfoot"><div class="lfootin"><button class="btn ghost" ' + act("prev") + (run.stage === 0 ? " disabled" : "") + ">" + ic("back") + " Back</button>" + primary + "</div></div>";
  app.innerHTML = h;
  measureTop();
  window.scrollTo(0, 0);
  focusAfterRender(session.focusIntent === "feedback" ? "feedback" : "title");
  return true;
}

/* ---------- blank brief: your own system, generic self-check ---------- */
function blankBody(b, run, stageId) {
  var st = b.stages[stageId], ticks = (run.checks && run.checks[stageId]) || [], h = "";
  if (run.stage === 0) {
    h += '<label class="st-field"><span>Your system in one line</span><textarea class="st-in st-note" data-note="1" rows="2" maxlength="' + NOTE_MAX +
      '" aria-label="Your system in one line" placeholder="A photo-sharing app for 10 million people">' + esc(session.studioNote || "") + "</textarea></label>" +
      '<div class="q-hint">Kept in this browser only. It is not part of the exported progress file.</div>';
  } else if (session.studioNote) {
    h += '<div class="panelcard st-given"><h3>Your system</h3><p>' + esc(session.studioNote) + "</p></div>";
  }
  h += '<div class="st-sub">Tick what you covered on paper.</div><div class="st-palette st-checks" role="group" aria-label="Self check">';
  st.items.forEach(function(t, i) {
    var on = !!ticks[i];
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("check", String(i)) + ' aria-pressed="' + on + '">' + esc(t) + "</button>";
  });
  return h + "</div>";
}
function blankCompare(b, run) {
  var sum = blankSummary(b, run), h = "";
  h += '<div class="st-score"><b>' + sum.got + " / " + sum.of + "</b><span>self-check items ticked across the six stages</span></div>";
  h += '<div class="panelcard st-given"><h3>Your system</h3><p>' + esc(session.studioNote || "") + "</p></div>";
  h += '<ul class="st-list st-stages">';
  STAGES.slice(0, 6).forEach(function(id) {
    var items = b.stages[id].items, ticks = (run.checks && run.checks[id]) || [], got = items.filter(function(_, i) { return ticks[i]; }).length;
    h += "<li>" + mark(got === items.length) + "<span><b>" + esc(STAGE_LABEL[id]) + ":</b> " + got + " of " + items.length + "</span></li>";
  });
  h += '</ul><div class="st-sub">What next? Tick what applies.</div><div class="st-palette" role="group" aria-label="Next steps">';
  b.reflect.forEach(function(t, i) {
    var on = !!(run.reflect && run.reflect[i]);
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("reflect", String(i)) + ' aria-pressed="' + on + '">' + esc(t) + "</button>";
  });
  return h + '</div><button class="btn ghost" ' + act("restart") + ">Start over</button>";
}
function renderBlank(b, run) {
  var stageId = STAGES[run.stage], n = STAGES.length, last = stageId === "compare";
  var st = b.stages[stageId], uc = "var(--u11)";
  var h = topBar() +
    '<div class="lhead" style="--uc:' + uc + '"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>' + esc(b.title) + "</b><span>Design studio</span></div>" +
      '<span class="stepcount">Stage ' + (run.stage + 1) + " / " + n + "</span>" +
    '</div><div class="wrap"><div class="ptrack"><i style="width:' + Math.round(run.stage / n * 100) + '%"></i></div></div></div>';
  h += noticeBar() + '<div class="wrap lbody" style="--uc:' + uc + '">';
  h += '<div class="chiprow"><span class="chip k-technique">' + ic("boxes") + "<span>" + esc(STAGE_LABEL[stageId]) + '</span></span><span class="chip">' + ic("route") + "<span>Stage " + (run.stage + 1) + " of " + n + "</span></span></div>";
  h += '<h1 class="ltitle">' + esc(last ? "Review your design" : st.title) + "</h1>";
  if (run.stage === 0) h += '<div class="st-brief-row">' + inlineMascot("think", "studio-nodo") + '<div class="lshort">' + esc(b.brief) + "</div></div>";
  if (st) h += '<div class="prose"><p>' + esc(st.prompt) + "</p></div>";
  h += last ? blankCompare(b, run) : blankBody(b, run, stageId);
  h += "</div>";
  var noteOk = (session.studioNote || "").length >= NOTE_MIN;
  var primary = last ? '<button class="btn good" ' + act("finish") + ">Finish " + ic("next") + "</button>"
    : '<button class="btn" ' + act("next") + ((run.stage === 0 && !noteOk) ? " disabled" : "") + ">Next stage " + ic("next") + "</button>";
  h += '<div class="lfoot"><div class="lfootin"><button class="btn ghost" ' + act("prev") + (run.stage === 0 ? " disabled" : "") + ">" + ic("back") + " Back</button>" + primary + "</div></div>";
  app.innerHTML = h;
  measureTop();
  window.scrollTo(0, 0);
  focusAfterRender("title");
  return true;
}
