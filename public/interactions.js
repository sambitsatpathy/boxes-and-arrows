/* Central event routing: one delegated click handler on #app, keyboard shortcuts
   and the resize-driven sticky-header measurement. No inline handlers (CSP). */
import {session, byId} from "./state.js";
import {isAnswered, answer, goNext, goPrev, predict} from "./quiz.js";
import {predictState} from "./render/quiz-view.js";
import {measureTop} from "./render/chrome.js";
import {choiceOrder} from "./util.js";

export function bindEvents(app, actions) {
  app.addEventListener("click", function(e) {
    var t = e.target.closest("[data-act]");
    /* Outside click dismisses the glossary popover; the click itself still lands. */
    var pop = document.getElementById("term-pop");
    if (pop && !pop.contains(e.target) && !(t && t.dataset.act === "term")) actions.termClose(false);
    if (!t || !app.contains(t)) return;
    var a = t.dataset.act;
    if (a === "theme") actions.theme();
    else if (a === "dismiss") actions.dismiss();
    else if (a === "home") actions.home();
    else if (a === "continue") actions.continue();
    else if (a === "review") actions.review();
    else if (a === "open") actions.open(t.dataset.id, +t.dataset.ui);
    else if (a === "exam") actions.exam(+t.dataset.ui);
    else if (a === "answer") actions.answer(+t.dataset.i);
    else if (a === "predict") actions.predict(+t.dataset.i);
    else if (a === "reveal") actions.reveal();
    else if (a === "next") actions.next();
    else if (a === "prev") actions.prev();
    else if (a === "studio") actions.studio(t.dataset.op, t.dataset.v);
    else if (a === "openstudio") actions.openStudio(t.dataset.id);
    else if (a === "canvas") actions.canvas(t.dataset.op, t.dataset.v, t);
    else if (a === "opencanvas") actions.openCanvas();
    else if (a === "napkin") actions.napkin(t.dataset.op, t.dataset.v, t);
    else if (a === "opennapkin") actions.openNapkin();
    else if (a === "opensaved") actions.openSaved();
    else if (a === "saved") actions.saved(t.dataset.op, t.dataset.v, t);
    else if (a === "find") actions.find();
    else if (a === "openlesson") actions.openLesson(t.dataset.id);
    else if (a === "export") actions.exportProgress();
    else if (a === "import") actions.importProgress();
    else if (a === "placeout") actions.placeOut(+t.dataset.ui);
    else if (a === "term") actions.term(t);
    else if (a === "termclose") actions.termClose(true);
    else if (a === "copylink") actions.copyLink(t.dataset.route, t);
  });
  /* Typed estimates: keep a draft, never re-render (it would drop the caret). */
  app.addEventListener("input", function(e) {
    var t = e.target;
    if (t && t.matches && t.matches("[data-num]")) actions.studioInput(t.dataset.num, t.value);
    else if (t && t.matches && t.matches("[data-note]")) actions.studioNote(t.value);
    else if (t && t.matches && t.matches("[data-find]")) actions.findQuery(t.value);
    else if (t && t.matches && t.matches("[data-canvas]")) actions.canvasInput(t.dataset.canvas, t.value);
    else if (t && t.matches && t.matches("[data-napkin]")) actions.napkinInput(t.dataset.napkin, t.value, false);
    else if (t && t.matches && t.matches("[data-napkin-slider]")) actions.napkinInput(t.dataset.napkinSlider, t.value, true);
    else if (t && t.matches && t.matches("[data-saved-note]")) actions.savedNote(t.dataset.savedNote, t.value);
    else if (t && t.matches && t.matches("[data-saved-filter]")) actions.savedFilter(t.value);
  });
  /* Box label commits on change (blur/Enter), then the diagram redraws. */
  app.addEventListener("change", function(e) {
    var t = e.target;
    if (t && t.matches && t.matches("[data-canvas-label]"))
      actions.canvasLabel(t.dataset.canvasLabel, t.value);
  });
  document.addEventListener("keydown", function(e) {
    /* Typing in a field must never trigger shortcuts (Shift+E, digits, arrows). */
    var tg = e.target;
    if (tg && (tg.tagName === "INPUT" || tg.tagName === "TEXTAREA") && e.key !== "Escape") return;
    /* Shift+E / Shift+I work in every view; no visible controls to restyle. */
    if (e.shiftKey && (e.key === "E" || e.key === "I")) {
      e.preventDefault();
      if (e.key === "E") actions.exportProgress(); else actions.importProgress();
      return;
    }
    /* Escape closes the glossary popover first, then means "leave the activity". */
    if (e.key === "Escape") {
      if (session.termPop) { e.preventDefault(); actions.termClose(true); }
      else if (session.view !== "home") { e.preventDefault(); session.notice = ""; actions.home(); }
      return;
    }
    /* While the popover is open, lesson shortcuts (digits, arrows) stay parked. */
    if (session.termPop) return;
    if (session.view === "napkin" || session.view === "saved") return;
    if (session.view === "canvas") {
      var boxEl = tg && tg.closest ? tg.closest("[data-canvas-box]") : null;
      if (boxEl && actions.canvasKey(e, boxEl.dataset.canvasBox)) return;
      return;
    }
    if (session.view === "studio") {
      if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key >= "1" && e.key <= "4") actions.studioKey(+e.key);
      return;
    }
    if (session.view !== "lesson") return;
    var L = byId(session.curId); if (!L) return;
    var st = L.steps[session.step];
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key >= "1" && e.key <= "4") {
      /* Keys follow the DISPLAYED order; answer() takes the original option index. */
      if (st && st.quiz && !isAnswered(st)) { var i = choiceOrder(st.quiz)[+e.key - 1]; if (i != null) answer(i); }
      /* A pending prediction takes the digits the same way. */
      var ps = predictState(st);
      if (ps && ps.picked === null) { var pi = choiceOrder(st.predict)[+e.key - 1]; if (pi != null) predict(pi); }
      return;
    }
    /* Held arrows must not skip several steps; Escape and digits are untouched. */
    if (e.repeat && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
  });
  window.addEventListener("resize", measureTop);
}