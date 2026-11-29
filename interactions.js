/* Central event routing: one delegated click handler on #app, keyboard shortcuts
   and the resize-driven sticky-header measurement. No inline handlers (CSP). */
import {session, byId} from "../state.js?v=1";
import {isAnswered, answer, goNext, goPrev} from "../quiz.js?v=1";
import {measureTop} from "./render/chrome.js?v=1";

export function bindEvents(app, actions) {
  app.addEventListener("click", function(e) {
    var t = e.target.closest("[data-act]");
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
    else if (a === "next") actions.next();
    else if (a === "prev") actions.prev();
  });
  document.addEventListener("keydown", function(e) {
    /* Shift+E / Shift+I work in every view; no visible controls to restyle. */
    if (e.shiftKey && (e.key === "E" || e.key === "I")) {
      e.preventDefault();
      if (e.key === "E") actions.exportProgress(); else actions.importProgress();
      return;
    }
    if (session.view !== "lesson") return;
    var L = byId(session.curId); if (!L) return;
    var st = L.steps[session.step];
    if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key >= "1" && e.key <= "4") {
      if (st && st.quiz && !isAnswered(st)) { var i = +e.key - 1; if (st.quiz.choices[i]) answer(i); }
      return;
    }
    if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); goPrev(); }
    else if (e.key === "Escape") { session.notice = ""; actions.home(); }
  });
  window.addEventListener("resize", measureTop);
}
