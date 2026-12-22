/* Notes and bookmarks (R20): pure logic. No DOM and no app state, so
   node:test can drive it. A bookmark is just a pointer to a lesson:
   it can be set on a locked lesson from search, but opening the
   lesson still respects locks and hearts. Notes are plain text,
   rendered escaped by the views; nothing here interprets markup. */

export const NOTE_MAX = 2000; /* characters per lesson note */
export const MAX_BOOKMARKS = 200;
export const MAX_NOTES = 200;

function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function ts(v) {
  return typeof v === "number" && isFinite(v) && v > 0 ? Math.floor(v) : 0;
}
function lessonId(v) {
  return typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,60}$/.test(v) ? v : null;
}

export function emptySaved() { return { bookmarks: {}, notes: {} }; }

/* Repair saved data from storage or an import. When the caller knows
   the course (validIds), entries for lessons that no longer exist are
   dropped rather than kept as dead pointers; without a course list,
   well-shaped ids survive. Note text is capped, never interpreted. */
export function cleanSavedState(v, validIds) {
  var out = emptySaved();
  if (!isObj(v)) return out;
  var valid = null;
  if (validIds) {
    valid = {};
    (Array.isArray(validIds) ? validIds : Object.keys(validIds)).forEach(function (id) {
      valid[id] = true;
    });
  }
  function keep(id) { return !!id && (!valid || !!valid[id]); }
  if (isObj(v.bookmarks)) {
    Object.keys(v.bookmarks).forEach(function (raw) {
      var id = lessonId(raw);
      if (!keep(id) || Object.keys(out.bookmarks).length >= MAX_BOOKMARKS) return;
      out.bookmarks[id] = ts(v.bookmarks[raw]);
    });
  }
  if (isObj(v.notes)) {
    Object.keys(v.notes).forEach(function (raw) {
      var id = lessonId(raw), n = v.notes[raw];
      if (!keep(id) || !isObj(n) || typeof n.text !== "string") return;
      var text = n.text.slice(0, NOTE_MAX);
      if (!text.trim() || Object.keys(out.notes).length >= MAX_NOTES) return;
      out.notes[id] = { text: text, updated: ts(n.updated) };
    });
  }
  return out;
}

function ensure(saved) {
  if (!isObj(saved)) return emptySaved();
  if (!isObj(saved.bookmarks)) saved.bookmarks = {};
  if (!isObj(saved.notes)) saved.notes = {};
  return saved;
}

export function isBookmarked(saved, id) {
  return !!(saved && isObj(saved.bookmarks) && id in saved.bookmarks);
}
export function noteFor(saved, id) {
  var n = saved && isObj(saved.notes) ? saved.notes[id] : null;
  return isObj(n) && typeof n.text === "string" && n.text.trim() ? n : null;
}

/* Toggle a bookmark in place; returns the new state (true = saved).
   At the cap, a new bookmark is refused rather than evicting an old
   one silently. */
export function toggleBookmark(saved, id, now) {
  saved = ensure(saved);
  if (!lessonId(id)) return false;
  if (id in saved.bookmarks) { delete saved.bookmarks[id]; return false; }
  if (Object.keys(saved.bookmarks).length >= MAX_BOOKMARKS) return false;
  saved.bookmarks[id] = ts(now) || Date.now();
  return true;
}
export function removeBookmark(saved, id) {
  saved = ensure(saved);
  if (!(id in saved.bookmarks)) return false;
  delete saved.bookmarks[id];
  return true;
}

/* Set (or, with blank text, clear) a lesson note. Text is stored as
   typed apart from the cap and trimmed ends, so the learner's line
   breaks survive. Returns the stored note, or null when cleared. */
export function setNote(saved, id, text, now) {
  saved = ensure(saved);
  if (!lessonId(id)) return null;
  var clean = String(text == null ? "" : text).slice(0, NOTE_MAX).trim();
  if (!clean) { delete saved.notes[id]; return null; }
  if (!(id in saved.notes) && Object.keys(saved.notes).length >= MAX_NOTES) return null;
  saved.notes[id] = { text: clean, updated: ts(now) || Date.now() };
  return saved.notes[id];
}
export function clearNote(saved, id) {
  saved = ensure(saved);
  if (!(id in saved.notes)) return false;
  delete saved.notes[id];
  return true;
}

export function savedCounts(saved) {
  saved = ensure(saved || {});
  return {
    bookmarks: Object.keys(saved.bookmarks).length,
    notes: Object.keys(saved.notes).length
  };
}

/* One row per lesson that is bookmarked, noted, or both, most recent
   activity first (note edit or bookmark, whichever is newer). */
export function savedEntries(saved) {
  saved = ensure(saved || {});
  var ids = {};
  Object.keys(saved.bookmarks).forEach(function (id) { ids[id] = true; });
  Object.keys(saved.notes).forEach(function (id) { ids[id] = true; });
  return Object.keys(ids).map(function (id) {
    var note = noteFor(saved, id);
    var bookmarkedAt = isBookmarked(saved, id) ? ts(saved.bookmarks[id]) : 0;
    return {
      id: id,
      bookmarked: bookmarkedAt > 0 || isBookmarked(saved, id),
      bookmarkedAt: bookmarkedAt,
      note: note,
      sortTs: Math.max(bookmarkedAt, note ? note.updated : 0)
    };
  }).sort(function (a, b) {
    return b.sortTs - a.sortTs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  });
}

/* Search the learner's own notes: every word must appear in the note
   text (case-insensitive substring, like lesson search tokens). */
export function searchNotes(saved, query) {
  var words = String(query || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length > 0; });
  if (!words.length) return [];
  return savedEntries(saved).filter(function (e) {
    if (!e.note) return false;
    var hay = e.note.text.toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) >= 0; });
  }).map(function (e) { return e.id; });
}

/* Filter the saved list by lesson title, unit title or note text.
   titleFor(id) returns the searchable label for a lesson. */
export function filterEntries(entries, query, titleFor) {
  var words = String(query || "").toLowerCase().split(/[^a-z0-9]+/)
    .filter(function (w) { return w.length > 0; });
  if (!words.length) return entries.slice();
  return entries.filter(function (e) {
    var hay = ((titleFor ? titleFor(e.id) : e.id) + " " +
      (e.note ? e.note.text : "")).toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) >= 0; });
  });
}

export function noteExcerpt(text, max) {
  var flat = String(text || "").replace(/\s+/g, " ").trim();
  var limit = max || 180;
  return flat.length > limit ? flat.slice(0, limit - 1).trimEnd() + "…" : flat;
}

var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function editedLabel(updated, now) {
  var t = ts(updated);
  if (!t) return "";
  var d = new Date(t), ref = new Date(ts(now) || Date.now());
  function day(x) { return x.getFullYear() + "-" + x.getMonth() + "-" + x.getDate(); }
  if (day(d) === day(ref)) return "Edited today";
  var yesterday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - 1);
  if (day(d) === day(yesterday)) return "Edited yesterday";
  var label = "Edited " + d.getDate() + " " + MONTHS[d.getMonth()];
  if (d.getFullYear() !== ref.getFullYear()) label += " " + d.getFullYear();
  return label;
}
