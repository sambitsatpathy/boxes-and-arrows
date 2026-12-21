/* Free practice canvas actions (R18): every state change lives here;
   render/canvas.js only draws. Saved designs autosave into S.canvas on
   each change. A design opened from a share link is a draft
   (session.canvasDraft) until the learner saves a copy, so a link can
   never overwrite saved work. No XP, hearts or progression effects. */
import {S, session, save} from "./state.js";
import {renderCanvas, currentDesign} from "./render/canvas.js";
import {MAX_DESIGNS, newDesign, addBox, moveBox, renameBox, deleteBox,
  duplicateBox, addArrow, toggleArrowKind, deleteArrow, setDesignText,
  toggleCheck, encodeShare, decodeShare, outlineText, boxById} from "./canvas.js";
import {buildRoute} from "./router.js";
import {copyText} from "./util.js";

var counter = 0;
function uid(prefix) {
  counter++;
  return prefix + Date.now().toString(36) + "-" + counter.toString(36) +
    Math.floor(Math.random() * 1296).toString(36);
}
function ensureState() {
  if (!S.canvas || !Array.isArray(S.canvas.designs))
    S.canvas = { designs: [], lastId: null };
  return S.canvas;
}
function persist(design) {
  if (session.canvasDraft && design === session.canvasDraft) return;
  var state = ensureState(), i = state.designs.findIndex(function (d) { return d.id === design.id; });
  if (i >= 0) state.designs[i] = design;
  else state.designs.push(design);
  state.lastId = design.id;
  session.canvasId = design.id;
  save();
}
function rerender() { renderCanvas({ keepScroll: true }); }
function replace(design) {
  if (session.canvasDraft) session.canvasDraft = design;
  else persist(design);
  rerender();
}

/* Open the canvas, optionally from a share payload. Returns
   "shared" | "bad-share" | "open" so app.js can normalise the URL. */
export function openCanvas(share) {
  ensureState();
  session.canvasNew = false;
  if (share) {
    if (session.canvasShareKey === share && session.canvasDraft) {
      renderCanvas();
      return "shared";
    }
    var decoded = decodeShare(share);
    if (!decoded) {
      session.canvasDraft = null;
      session.canvasShareKey = null;
      session.notice = "That shared design link could not be read, so here is your canvas instead.";
      session.focusIntent = "notice";
      renderCanvas();
      return "bad-share";
    }
    decoded.id = uid("d");
    decoded.title = decoded.title.replace(/ \(shared\)$/, "") + " (shared)";
    session.canvasDraft = decoded;
    session.canvasShareKey = share;
    session.canvasSel = null;
    session.canvasFrom = null;
    session.notice = "";
    renderCanvas();
    return "shared";
  }
  session.canvasDraft = null;
  session.canvasShareKey = null;
  session.notice = "";
  var design = currentDesign();
  if (design) {
    session.canvasId = design.id;
    ensureState().lastId = design.id;
    save();
  }
  renderCanvas();
  return "open";
}

export function canvasOp(op, v, btn) {
  var state = ensureState();
  var design = currentDesign();
  var now = Date.now();
  if (op === "new-menu") {
    session.canvasNew = !session.canvasNew;
    rerender();
    return;
  }
  if (op === "new") {
    if (session.canvasDraft &&
        !window.confirm("Discard the unsaved shared design and start a new one?"))
      return;
    if (state.designs.length >= MAX_DESIGNS) {
      session.notice = "You have " + MAX_DESIGNS + " saved designs. Delete one to start another.";
      session.focusIntent = "notice";
      rerender();
      return;
    }
    session.canvasDraft = null;
    session.canvasShareKey = null;
    session.canvasNew = false;
    session.canvasSel = null;
    session.canvasFrom = null;
    session.notice = "";
    persist(newDesign(v, uid("d"), now));
    rerender();
    return;
  }
  if (op === "open") {
    var target = state.designs.filter(function (d) { return d.id === v; })[0];
    if (!target) return;
    if (session.canvasDraft &&
        !window.confirm("Discard the unsaved shared design and open “" + target.title + "”?"))
      return;
    session.canvasDraft = null;
    session.canvasShareKey = null;
    session.canvasNew = false;
    session.canvasSel = null;
    session.canvasFrom = null;
    session.notice = "";
    state.lastId = target.id;
    session.canvasId = target.id;
    save();
    rerender();
    return;
  }
  if (op === "save-shared") {
    if (!session.canvasDraft) return;
    if (state.designs.length >= MAX_DESIGNS) {
      session.notice = "You have " + MAX_DESIGNS + " saved designs. Delete one, then save this copy.";
      session.focusIntent = "notice";
      rerender();
      return;
    }
    var copy = session.canvasDraft;
    session.canvasDraft = null;
    session.canvasShareKey = null;
    copy.updated = now;
    persist(copy);
    session.notice = "Saved “" + copy.title + "” to your designs.";
    rerender();
    return;
  }
  if (op === "discard-shared") {
    session.canvasDraft = null;
    session.canvasShareKey = null;
    session.canvasSel = null;
    session.canvasFrom = null;
    rerender();
    return;
  }
  if (!design) return;
  if (op === "add") {
    var before = design.boxes.length;
    var next = addBox(design, v, uid("b"), now);
    if (next.boxes.length > before) {
      session.canvasSel = next.boxes[next.boxes.length - 1].id;
      session.canvasFocus = session.canvasSel;
    }
    replace(next);
  } else if (op === "select") {
    selectBox(v);
  } else if (op === "connect-from") {
    session.canvasFrom = v;
    session.canvasSel = v;
    renderCanvas({ keepScroll: true, scrollDiagram: true });
  } else if (op === "connect-cancel") {
    session.canvasFrom = null;
    rerender();
  } else if (op === "connect-to") {
    if (!session.canvasFrom) return;
    var from = session.canvasFrom;
    session.canvasFrom = null;
    session.canvasSel = v;
    replace(addArrow(design, from, v, "sync", uid("a"), now));
  } else if (op === "duplicate") {
    var dup = duplicateBox(design, v, uid("b"), now);
    if (dup.boxes.length > design.boxes.length) {
      session.canvasSel = dup.boxes[dup.boxes.length - 1].id;
      session.canvasFocus = session.canvasSel;
    }
    replace(dup);
  } else if (op === "delete-box") {
    if (session.canvasSel === v) session.canvasSel = null;
    if (session.canvasFrom === v) session.canvasFrom = null;
    replace(deleteBox(design, v, now));
  } else if (op === "arrow-kind") {
    replace(toggleArrowKind(design, v, now));
  } else if (op === "arrow-del") {
    replace(deleteArrow(design, v, now));
  } else if (op === "check") {
    replace(toggleCheck(design, v, now));
  } else if (op === "copy-outline") {
    copyText(outlineText(design), btn, "Outline copied");
  } else if (op === "copy-link") {
    var encoded = encodeShare(design);
    if (!encoded) {
      session.notice = "This design is too large for a share link. Copy the outline instead.";
      session.focusIntent = "notice";
      rerender();
      return;
    }
    var url = location.origin + location.pathname +
      buildRoute({ name: "canvas", share: encoded });
    copyText(url, btn, "Share link copied");
  } else if (op === "delete-design") {
    if (session.canvasDraft) return;
    if (!window.confirm("Delete “" + design.title + "”? This cannot be undone."))
      return;
    state.designs = state.designs.filter(function (d) { return d.id !== design.id; });
    state.lastId = state.designs.length ? state.designs[0].id : null;
    session.canvasId = state.lastId;
    session.canvasSel = null;
    session.canvasFrom = null;
    session.notice = "Deleted “" + design.title + "”.";
    save();
    rerender();
  }
}

function selectBox(id) {
  var design = currentDesign();
  if (!design || !boxById(design, id)) return;
  if (session.canvasFrom && session.canvasFrom !== id) {
    canvasOp("connect-to", id);
    return;
  }
  session.canvasSel = id;
  rerender();
}

/* Drag/tap completion from render/canvas.js pointer handling. */
export function canvasDragDone(id, moved, x, y) {
  var design = currentDesign();
  if (!design) return;
  if (moved) {
    session.canvasSel = id;
    replace(moveBox(design, id, x, y, Date.now()));
  } else selectBox(id);
}

/* Title/notes typing: autosave without re-rendering (caret stays put). */
export function canvasInput(field, value) {
  var design = currentDesign();
  if (!design || (field !== "title" && field !== "notes")) return;
  var next = setDesignText(design, field, value, Date.now());
  if (session.canvasDraft) session.canvasDraft = next;
  else persist(next);
  if (field === "title") {
    var chip = document.querySelector(
      '[data-act="canvas"][data-op="open"][data-v="' + next.id + '"]');
    if (chip) chip.textContent = next.title;
  }
}
export function canvasLabel(id, value) {
  var design = currentDesign();
  if (!design) return;
  session.canvasSel = id;
  replace(renameBox(design, id, value, Date.now()));
}

/* Keyboard on a focused box: arrows nudge, Delete removes,
   Enter/Space selects or completes a connection. */
export function canvasKey(e, id) {
  var design = currentDesign();
  if (!design || !boxById(design, id)) return false;
  var step = e.shiftKey ? 24 : 8;
  var box = boxById(design, id);
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    session.canvasFocus = id;
    selectBox(id);
    return true;
  }
  if (e.key === "Delete" || e.key === "Backspace") {
    e.preventDefault();
    canvasOp("delete-box", id);
    return true;
  }
  var dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
  var dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
  if (dx || dy) {
    e.preventDefault();
    session.canvasSel = id;
    session.canvasFocus = id;
    replace(moveBox(design, id, box.x + dx, box.y + dy, Date.now()));
    return true;
  }
  return false;
}
