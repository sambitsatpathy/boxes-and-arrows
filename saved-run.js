/* Notes and bookmarks actions (R20): toggle, autosave, remove, clear,
   filter. Pure logic lives in saved.js, the saved view in
   render/saved.js. Toggles update the tapped button in place so the
   learner never loses their place in a lesson or search results. */
import {S, session, save, byId} from "./state.js";
import {renderSaved, savedResultsHTML} from "./render/saved.js";
import {emptySaved, isBookmarked, toggleBookmark, removeBookmark,
  setNote, clearNote, editedLabel, NOTE_MAX} from "./saved.js";

function ensureSaved() {
  if (!S.saved || typeof S.saved !== "object") S.saved = emptySaved();
  if (!S.saved.bookmarks) S.saved.bookmarks = {};
  if (!S.saved.notes) S.saved.notes = {};
  return S.saved;
}

export function openSaved() {
  renderSaved();
  return "ok";
}

/* Paint a bookmark toggle button to match state. The same markup is
   used in the lesson chip row and beside search results. */
export function paintBookmarkBtn(btn, on) {
  if (!btn) return;
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  btn.classList.toggle("is-on", !!on);
  var label = btn.querySelector("[data-bookmark-label]");
  if (label) label.textContent = on ? "Bookmarked" : "Bookmark";
  var title = btn.dataset.title || "";
  btn.setAttribute("aria-label",
    (on ? "Remove bookmark from " : "Bookmark ") + title);
}

export function savedOp(op, id, btn) {
  var saved = ensureSaved();
  if (op === "toggle") {
    var on = toggleBookmark(saved, id, Date.now());
    save();
    paintBookmarkBtn(btn, on);
    return;
  }
  if (op === "unbookmark") {
    removeBookmark(saved, id);
    save();
    if (session.view === "saved") renderSaved({ keepScroll: true });
    return;
  }
  if (op === "clearnote") {
    var L = byId(id);
    if (!window.confirm("Clear your note on “" + (L ? L.title : id) +
        "”? This cannot be undone.")) return;
    clearNote(saved, id);
    save();
    if (session.view === "saved") renderSaved({ keepScroll: true });
  }
}

/* Typing a note autosaves without re-rendering (the caret stays put);
   only the status line and character count repaint. */
export function savedNoteInput(id, text) {
  var saved = ensureSaved();
  var note = setNote(saved, id, text, Date.now());
  save();
  var status = document.getElementById("saved-note-status");
  if (status)
    status.textContent = note
      ? "Saved · " + editedLabel(note.updated).toLowerCase()
      : "Not saved yet";
  var count = document.getElementById("saved-note-count");
  if (count) count.textContent = Math.min(String(text || "").length, NOTE_MAX) +
    " / " + NOTE_MAX;
  return note;
}

export function savedFilterInput(value) {
  session.savedQuery = value;
  var box = document.getElementById("saved-results");
  if (box) box.innerHTML = savedResultsHTML(value);
}

export function bookmarked(id) { return isBookmarked(ensureSaved(), id); }
