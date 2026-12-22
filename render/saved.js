/* Saved view (R20): bookmarks and lesson notes in one place. HTML
   strings only; state changes live in saved-run.js, pure logic in
   saved.js. Note text is plain text and always escaped here. */
import {UNITS, S, session, byId, lessonUnit, unitUnlocked} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {savedEntries, savedCounts, filterEntries, noteExcerpt,
  editedLabel} from "../saved.js";

function unitTitle(id) {
  var ui = lessonUnit(id);
  return ui >= 0 ? UNITS[ui].num + " · " + UNITS[ui].title : "";
}
function entryHTML(e) {
  var L = byId(e.id);
  if (!L) return "";
  var ui = lessonUnit(e.id), ok = ui >= 0 && unitUnlocked(ui);
  var h = '<article class="saved-card">' +
    '<div class="saved-hd"><div class="saved-tt"><b>' + esc(L.title) + "</b>" +
    "<span>" + esc(unitTitle(e.id)) + (ok ? "" : " · locked for now") + "</span></div>" +
    '<span class="saved-chips">' +
    (e.bookmarked ? '<span class="chip saved-chip">' + ic("bookmark") + "<span>Bookmarked</span></span>" : "") +
    (e.note ? '<span class="chip saved-chip">' + ic("chat") + "<span>Note</span></span>" : "") +
    "</span></div>";
  if (e.note)
    h += '<p class="saved-note">' + esc(noteExcerpt(e.note.text)) + "</p>" +
      '<p class="small saved-edited">' + esc(editedLabel(e.note.updated)) + "</p>";
  h += '<div class="saved-actions">' +
    '<button type="button" class="btn ghost" data-act="openlesson" data-id="' +
      esc(e.id) + '"' + (ok ? "" : " disabled") + ">" +
      (ok ? "Open lesson" : ic("lock") + "Locked") + "</button>";
  if (e.bookmarked)
    h += '<button type="button" class="btn ghost" data-act="saved" data-op="unbookmark" data-v="' +
      esc(e.id) + '">Remove bookmark</button>';
  if (e.note)
    h += '<button type="button" class="btn ghost" data-act="saved" data-op="clearnote" data-v="' +
      esc(e.id) + '">Clear note</button>';
  return h + "</div></article>";
}

export function savedResultsHTML(query) {
  var entries = savedEntries(S.saved);
  if (!entries.length)
    return '<div class="find-none" role="status">' + inlineMascot("think", "find-nodo") +
      '<p class="small st-none">Nothing saved yet. Bookmark a lesson, or add a note ' +
      "while you read, and Nodo will keep it here.</p>" +
      '<button type="button" class="btn ghost" data-act="find">' + ic("eye") +
      " Search lessons</button></div>";
  var shown = filterEntries(entries, query, function (id) {
    var L = byId(id);
    return (L ? L.title : id) + " " + unitTitle(id);
  });
  if (!shown.length)
    return '<div class="find-none" role="status">' + inlineMascot("think", "find-nodo") +
      '<p class="small st-none">Nothing saved matches “' + esc(query) +
      "”. Try a shorter word.</p></div>";
  return '<div class="saved-list">' + shown.map(entryHTML).join("") + "</div>";
}

export function renderSaved(opt) {
  opt = opt || {};
  mascotHide();
  session.view = "saved";
  var counts = savedCounts(S.saved);
  var summary = counts.bookmarks + " bookmark" + (counts.bookmarks === 1 ? "" : "s") +
    " · " + counts.notes + " note" + (counts.notes === 1 ? "" : "s");
  var h = topBar() +
    '<div class="lhead" style="--uc:var(--u1)"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>Saved</b><span>Bookmarks and your notes</span></div></div></div>' +
    noticeBar() + '<div class="wrap lbody" style="--uc:var(--u1)">' +
    '<div class="st-intro-row">' + inlineMascot("think", "studio-nodo") +
    '<p class="small st-intro">Your own thinking, kept with the lessons it belongs to. ' +
    esc(summary) + ". Saved in this browser, and included in Export progress.</p></div>" +
    '<label class="st-field"><span>Filter saved</span><input class="st-in" type="search" ' +
      'data-saved-filter="1" autocomplete="off" placeholder="lesson, unit or words from a note…" ' +
      'aria-label="Filter bookmarks and notes" value="' + esc(session.savedQuery || "") + '"></label>' +
    '<div id="saved-results" aria-live="polite">' +
      savedResultsHTML(session.savedQuery || "") + "</div></div>";
  app.innerHTML = h;
  measureTop();
  if (!opt.keepScroll) window.scrollTo(0, 0);
  focusAfterRender("title");
  return true;
}
