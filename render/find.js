/* Search and glossary view (R9). Typing updates only #find-results, never the input. */
import {LESSONS, UNITS, S, session, byId, lessonUnit, unitUnlocked} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {searchGlossary, searchLessons, searchResultLabel, tokens} from "../glossary.js";
import {slugifyTerm, buildRoute} from "../router.js";
import {noteFor, searchNotes, noteExcerpt} from "../saved.js";
import {bookmarkChipHTML} from "./lesson.js";

function openBtn(id, label) {
  var ui = lessonUnit(id), L = byId(id);
  if (!L) return "";
  var ok = ui >= 0 && unitUnlocked(ui);
  return '<button class="btn ghost st-open" data-act="openlesson" data-id="' + esc(id) + '"' + (ok ? "" : " disabled") + ">" +
    esc(label || L.title) + (ok ? "" : " (locked)") + "</button>";
}
/* Course-map titles are sometimes shorter than lesson titles ("Sagas &
   Distributed Tx"); index both so the name a learner saw is searchable. */
var MAP_TITLES = {};
UNITS.forEach(function(u) { u.lessons.forEach(function(e) { MAP_TITLES[e.id] = e.title; }); });
export function findResultsHTML(q) {
  var qq = String(q || ""), has = tokens(qq).length > 0, h = "";
  var terms = searchGlossary(qq), lessons = has ? searchLessons(qq, LESSONS, 12, MAP_TITLES) : [];
  var noteIds = has ? searchNotes(S.saved, qq).filter(function(id) {
    return byId(id) && noteFor(S.saved, id);
  }) : [];
  if (has && (terms.length || lessons.length || noteIds.length))
    h += '<p class="small find-count" role="status">' +
      esc(searchResultLabel(noteIds.length, lessons.length, terms.length)) +
      ' for \u201c' + esc(qq) + '\u201d</p>';
  if (has && !terms.length && !lessons.length && !noteIds.length) return '<div class="find-none" role="status">' + inlineMascot("think", "find-nodo") + '<p class="small st-none">Nothing matches “' + esc(qq) + "”. Nodo checked the whole graph. Try a shorter word.</p></div>";
  if (noteIds.length) {
    h += '<h2 class="st-h">Your notes</h2><div class="lessons">';
    noteIds.forEach(function(id) {
      var L = byId(id), ui = lessonUnit(id), ok = ui >= 0 && unitUnlocked(ui);
      var note = noteFor(S.saved, id);
      if (!L || !note) return;
      h += '<button class="lrow' + (ok ? "" : " locked") + '" data-act="openlesson" data-id="' + esc(id) + '"' + (ok ? "" : " disabled") + ">" +
        '<span class="idx">' + ic("chat") + '</span><span class="tt"><b>' + esc(L.title) + "</b><span>" +
        esc(noteExcerpt(note.text, 140)) + "</span></span>" +
        (ok ? '<svg class="ic caret"><use href="#i-next"/></svg>' : ic("lock")) + "</button>";
    });
    h += "</div>";
  }
  if (lessons.length) {
    h += '<h2 class="st-h">Lessons</h2><div class="lessons">';
    lessons.forEach(function(id) {
      var L = byId(id), ui = lessonUnit(id), ok = unitUnlocked(ui);
      /* The bookmark toggle sits beside the row, not inside it: a
         bookmark is only a pointer, so even a locked lesson can be
         saved for later. Opening it still respects the lock. */
      h += '<div class="find-row"><button class="lrow' + (ok ? "" : " locked") + '" data-act="openlesson" data-id="' + esc(id) + '"' + (ok ? "" : " disabled") + ">" +
        '<span class="idx">' + ic("boxes") + '</span><span class="tt"><b>' + esc(L.title) + "</b><span>" + esc(L.summary) +
        (noteFor(S.saved, id) ? " \u00b7 Note" : "") + "</span></span>" +
        (ok ? '<svg class="ic caret"><use href="#i-next"/></svg>' : ic("lock")) + "</button>" +
        bookmarkChipHTML(id, L.title) + "</div>";
    });
    h += "</div>";
  }
  if (terms.length) {
    h += '<h2 class="st-h">' + (has ? "Glossary" : "Glossary, A to Z") + '</h2><dl class="st-gloss">';
    terms.forEach(function(g) {
      var slug = slugifyTerm(g.t);
      var target = session.findTerm === slug;
      h += "<div class=\"st-term" + (target ? " st-term-target" : "") + "\" id=\"term-" + slug + "\"><dt>" + esc(g.t) +
        ' <button type="button" class="copylink" data-act="copylink" data-route="' + esc(buildRoute({name: "glossary", slug: slug})) +
        '" aria-label="Copy link to ' + esc(g.t) + '">' + ic("route") + "Copy link</button></dt><dd>" + esc(g.d) + " " +
        openBtn(g.l, "Learn it in “" + (byId(g.l) ? byId(g.l).title : g.l) + "”") + "</dd></div>";
    });
    h += "</dl>";
  }
  return h;
}
export function renderFind() {
  mascotHide();
  session.view = "find";
  var h = topBar() +
    '<div class="lhead" style="--uc:var(--u1)"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>Search and glossary</b><span>Find a lesson or a term</span></div></div></div>' +
    noticeBar() + '<div class="wrap lbody" style="--uc:var(--u1)">' +
    '<label class="st-field"><span>Search the course</span><input class="st-in" type="search" data-find="1" autocomplete="off" ' +
      'placeholder="cache, sharding, idempotency…" aria-label="Search lessons and glossary" value="' + esc(session.findQuery || "") + '"></label>' +
    '<div id="find-results" aria-live="polite">' + findResultsHTML(session.findQuery) + "</div></div>";
  app.innerHTML = h;
  measureTop();
  /* Glossary deep link (R15): land on the term, not the top of the list. */
  var el = session.findTerm ? document.getElementById("term-" + session.findTerm) : null;
  if (el) el.scrollIntoView({block: "center", behavior: "auto"});
  else window.scrollTo(0, 0);
  focusAfterRender("title");
  return true;
}
