/* Napkin-math actions (R19): opening (plain or from a share link),
   presets, live input updates with autosave, copy summary/share link.
   Pure logic lives in napkin.js, the view in render/napkin.js. */
import {S, session, save} from "./state.js";
import {renderNapkin, currentNapkin, napkinResultsHTML, presetNoteText}
  from "./render/napkin.js";
import {presetById, presetFor, cleanInputs, summaryText, encodeInputs,
  decodeInputs, fmtCount, fmtBytes} from "./napkin.js";
import {copyText} from "./util.js";
import {buildRoute} from "./router.js";

/* share: undefined for the plain route, the encoded payload for a
   share link. Returns "bad-share" when the payload does not decode,
   so app.js can normalise the URL; the view then shows the saved
   assumptions with a notice. A good share loads as a session
   override and never overwrites the saved assumptions. */
export function openNapkin(share) {
  session.napkinInputs = null;
  if (share !== undefined) {
    var decoded = decodeInputs(share);
    if (!decoded) {
      session.notice = "That napkin-math link could not be read, so here are your saved assumptions instead.";
      session.focusIntent = "notice";
      renderNapkin();
      return "bad-share";
    }
    session.napkinInputs = decoded;
  }
  renderNapkin();
  return "ok";
}

function adopt(inputs) {
  var clean = cleanInputs(inputs);
  S.napkin = { inputs: clean, preset: presetFor(clean) };
  session.napkinInputs = null;
  save();
  return S.napkin;
}

export function napkinOp(op, v, btn) {
  var cur = currentNapkin();
  if (op === "preset") {
    var p = presetById(v);
    if (!p) return;
    session.notice = "";
    adopt(p.inputs);
    renderNapkin({ keepScroll: true });
  } else if (op === "copy-summary") {
    copyText(summaryText(cur.inputs, cur.preset), btn, "Summary copied");
  } else if (op === "copy-link") {
    var encoded = encodeInputs(cur.inputs);
    if (!encoded) {
      copyText(summaryText(cur.inputs, cur.preset), btn,
        "Too large to share as a link; summary copied instead");
      return;
    }
    var url = location.origin + location.pathname +
      buildRoute({ name: "napkin", share: encoded });
    copyText(url, btn, "Link copied: " + url);
  }
}

/* One keystroke or slider move: persist, then repaint only the
   results, the preset chips, the paired control and the echo, so the
   field being edited keeps its caret and value. A half-typed empty
   or non-numeric field changes nothing until it parses again. */
export function napkinInput(key, value, fromSlider) {
  if (value === "" || value === null || value === undefined) return;
  var n = Number(value);
  if (!isFinite(n)) return;
  var cur = currentNapkin();
  var next = {};
  Object.keys(cur.inputs).forEach(function (k) { next[k] = cur.inputs[k]; });
  next[key] = n;
  var saved = adopt(next);
  var box = document.getElementById("napkin-results");
  if (box) box.innerHTML = napkinResultsHTML(saved.inputs);
  document.querySelectorAll("[data-napkin-preset]").forEach(function (chip) {
    var on = chip.getAttribute("data-napkin-preset") === saved.preset;
    chip.classList.toggle("on", on);
    if (chip.tagName === "BUTTON") chip.setAttribute("aria-pressed", on);
  });
  var note = document.getElementById("napkin-preset-note");
  if (note) note.textContent = presetNoteText(saved.preset);
  var pair = document.querySelector(fromSlider
    ? '[data-napkin="' + key + '"]' : '[data-napkin-slider="' + key + '"]');
  if (pair) pair.value = saved.inputs[key];
  var echo = document.getElementById("nk-echo-" + key);
  if (echo) echo.textContent = key === "dau"
    ? "= " + fmtCount(saved.inputs[key]) + " users"
    : "= " + fmtBytes(saved.inputs[key] * 1000) + " per record";
}
