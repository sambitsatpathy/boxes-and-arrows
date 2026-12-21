/* Napkin-math calculator view (R19). HTML strings only; state changes
   live in napkin-run.js, pure estimation logic in napkin.js. Typing
   updates only #napkin-results (plus echoes and preset chips), never
   the whole view, so the caret and slider thumb stay put. */
import {S, session} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {FIELDS, PRESETS, presetById, presetFor, cleanInputs, compute,
  fmtInput, fmtQps, fmtBytes, fmtCount} from "../napkin.js";

/* A shared link loads as a session override; the learner's saved
   assumptions are untouched until they change something. */
export function currentNapkin() {
  if (session.napkinInputs)
    return { inputs: cleanInputs(session.napkinInputs),
      preset: presetFor(session.napkinInputs), shared: true };
  var saved = S.napkin || {};
  return { inputs: cleanInputs(saved.inputs),
    preset: saved.preset || "custom", shared: false };
}
function act(op, v) {
  return 'data-act="napkin" data-op="' + op + '"' +
    (v !== undefined ? ' data-v="' + esc(v) + '"' : "");
}
export function presetNoteText(presetId) {
  var p = presetById(presetId);
  return p ? p.note + " Assumptions to argue with, not facts."
    : "Custom assumptions. Say each one out loud; that is the skill being practised.";
}
function echoText(field, value) {
  if (field.key === "dau") return "= " + fmtCount(value) + " users";
  if (field.key === "recordKB") return "= " + fmtBytes(value * 1000) + " per record";
  return "";
}
function fieldHTML(field, value) {
  var h = '<div class="nk-field"><label class="st-field" for="nk-' + field.key + '">' +
    "<span>" + esc(field.label) + ' <small class="nk-unit">' + esc(field.unit) +
    '</small></span></label><div class="st-inwrap">' +
    '<input class="st-in nk-in" id="nk-' + field.key + '" type="number" inputmode="decimal" ' +
    'min="' + field.min + '" max="' + field.max + '" step="' + field.step +
    '" data-napkin="' + field.key + '" value="' + value + '" aria-describedby="nk-hint-' +
    field.key + '">';
  var echo = echoText(field, value);
  if (echo) h += '<small class="nk-echo" id="nk-echo-' + field.key + '">' + esc(echo) + "</small>";
  h += "</div>";
  if (field.slider)
    h += '<input class="nk-slider" type="range" min="' + field.min + '" max="' +
      (field.sliderMax || field.max) + '" step="' + field.step +
      '" data-napkin-slider="' + field.key + '" value="' +
      Math.min(value, field.sliderMax || field.max) +
      '" aria-label="' + esc(field.label) + ' slider">';
  h += '<p class="nk-hint" id="nk-hint-' + field.key + '">' + esc(field.hint) + "</p></div>";
  return h;
}
export function napkinResultsHTML(rawInputs) {
  var c = compute(rawInputs), r = c.results;
  var h = '<div class="nk-headline" role="group" aria-label="Headline estimates">' +
    '<div class="nk-stat"><b>' + esc(fmtQps(r.peakQps)) + "</b><span>peak traffic</span></div>" +
    '<div class="nk-stat"><b>' + esc(fmtBytes(r.storageTotal)) + "</b><span>total stored</span></div>" +
    '<div class="nk-stat"><b>' + esc(fmtCount(r.servers)) + "</b><span>app servers at peak</span></div></div>";
  c.sections.forEach(function (s) {
    h += '<section class="panelcard nk-section"><h3>' + esc(s.title) + '</h3><dl class="nk-rows">';
    s.rows.forEach(function (row) {
      h += '<div class="nk-row"><dt>' + esc(row.label) + '</dt><dd class="nk-value">' +
        esc(row.value) + '</dd><dd class="nk-working">' + esc(row.working) + "</dd></div>";
    });
    h += "</dl></section>";
  });
  return h;
}

export function renderNapkin(opt) {
  opt = opt || {};
  mascotHide();
  session.view = "napkin";
  var cur = currentNapkin();
  var uc = "var(--u11)";
  var h = topBar() +
    '<div class="lhead" style="--uc:' + uc + '"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>Napkin math</b><span>Design studio · practice</span></div>' +
      '<span class="stepcount">always open</span>' +
    "</div></div>";
  h += noticeBar() + '<div class="wrap lbody" style="--uc:' + uc + '">';
  h += '<h1 class="ltitle cv-title">Estimate it on a napkin</h1>';
  h += '<div class="st-brief-row">' + inlineMascot("think", "studio-nodo") +
    '<div class="lshort">No score and no black box: change an assumption and ' +
    "every result shows its working, ready to say out loud.</div></div>";
  if (cur.shared)
    h += '<div class="panelcard cv-panel"><h3>Shared assumptions</h3>' +
      '<p class="small">Someone shared this estimate with you. Your saved ' +
      "assumptions are untouched until you change something here.</p></div>";

  h += '<div class="st-sub">Start from a preset</div>' +
    '<div class="st-palette" role="group" aria-label="Estimation presets">';
  PRESETS.forEach(function (p) {
    var on = cur.preset === p.id;
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("preset", p.id) +
      ' data-napkin-preset="' + p.id + '" aria-pressed="' + on + '">' +
      esc(p.label) + "</button>";
  });
  h += '<span class="st-chip nk-custom' + (cur.preset === "custom" ? " on" : "") +
    '" data-napkin-preset="custom" aria-hidden="true">Custom</span></div>';
  h += '<p class="small nk-preset-note" id="napkin-preset-note">' +
    esc(presetNoteText(cur.preset)) + "</p>";

  var group = null;
  FIELDS.forEach(function (f) {
    if (f.group !== group) {
      if (group !== null) h += "</div>";
      group = f.group;
      h += '<h2 class="st-h nk-group">' + esc(group) + '</h2><div class="nk-fields">';
    }
    h += fieldHTML(f, cur.inputs[f.key]);
  });
  h += "</div>";

  h += '<h2 class="st-h nk-group">The estimate</h2>' +
    '<p class="small">The one shortcut: a day has 86,400 seconds, rounded to 10⁵. ' +
    "Daily counts ÷ 10⁵ ≈ per-second rates. Round to the nearest power of ten — " +
    "interviewers check the magnitude, not the digits.</p>";
  h += '<div id="napkin-results" aria-live="polite">' +
    napkinResultsHTML(cur.inputs) + "</div>";

  h += '<div class="st-palette cv-share">' +
    '<button class="btn ghost" ' + act("copy-summary") + ">Copy summary</button>" +
    '<button class="btn ghost" ' + act("copy-link") + ">Copy share link</button></div>";
  h += '<p class="small">Assumptions autosave in this browser and travel with ' +
    "Export progress. A share link carries them in the URL; opening one never " +
    "overwrites your saved assumptions.</p>";
  h += "</div>";
  var scrollY = opt.keepScroll ? window.scrollY : 0;
  app.innerHTML = h;
  measureTop();
  window.scrollTo(0, scrollY);
  if (!opt.keepScroll) focusAfterRender("main");
  return true;
}
