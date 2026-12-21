/* Free practice canvas view (R18). HTML strings only; state changes live
   in canvas-run.js, pure design logic in canvas.js. The diagram is one
   SVG in a fixed 720x480 space that scales to the column, so it works
   at phone width; boxes are focusable and every pointer action has a
   button/list equivalent below the diagram. */
import {S, session} from "../state.js";
import {esc, ic, topBar, noticeBar, measureTop, focusAfterRender} from "./chrome.js";
import {mascotHide, inlineMascot} from "./mascot.js";
import {PALETTE, TEMPLATES, CHECKLIST, CANVAS_W, CANVAS_H, BOX_W, BOX_H,
  MAX_DESIGNS, MAX_BOXES, TITLE_MAX, LABEL_MAX, NOTES_MAX, paletteItem, boxById} from "../canvas.js";

export function currentDesign() {
  if (session.canvasDraft) return session.canvasDraft;
  var list = (S.canvas && S.canvas.designs) || [];
  for (var i = 0; i < list.length; i++)
    if (list[i].id === session.canvasId) return list[i];
  return list.filter(function (d) { return d.id === (S.canvas && S.canvas.lastId); })[0]
    || list[0] || null;
}
function act(op, v) {
  return 'data-act="canvas" data-op="' + op + '"' +
    (v !== undefined ? ' data-v="' + esc(v) + '"' : "");
}
/* Split a label over at most two lines for the box. */
function labelLines(label) {
  var words = String(label).split(/\s+/), lines = [""];
  words.forEach(function (w) {
    var cur = lines[lines.length - 1];
    if (cur && (cur + " " + w).length > 16 && lines.length < 2) lines.push(w);
    else lines[lines.length - 1] = cur ? cur + " " + w : w;
  });
  return lines;
}
function arrowGeom(design, a) {
  var from = boxById(design, a.from), to = boxById(design, a.to);
  if (!from || !to) return null;
  var x1 = from.x + BOX_W / 2, y1 = from.y + BOX_H / 2;
  var x2 = to.x + BOX_W / 2, y2 = to.y + BOX_H / 2;
  /* Trim to the box edges along the centre line. */
  var dx = x2 - x1, dy = y2 - y1;
  var scale = Math.min(
    dx ? (BOX_W / 2) / Math.abs(dx) : Infinity,
    dy ? (BOX_H / 2) / Math.abs(dy) : Infinity);
  if (!isFinite(scale)) scale = 0;
  return { x1: x1 + dx * scale, y1: y1 + dy * scale,
    x2: x2 - dx * scale, y2: y2 - dy * scale,
    mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
}
function svgHTML(design) {
  var h = '<svg class="cv-svg" viewBox="0 0 ' + CANVAS_W + " " + CANVAS_H +
    '" role="group" aria-label="Design diagram. Tab to a box, arrow keys move it, Delete removes it.">' +
    '<defs><marker id="cv-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" ' +
    'markerHeight="7" orient="auto-start-reverse"><path class="cv-arrowhead" d="M0 0L10 5L0 10z"/></marker></defs>';
  design.arrows.forEach(function (a) {
    var g = arrowGeom(design, a);
    if (!g) return;
    var from = boxById(design, a.from), to = boxById(design, a.to);
    h += '<g class="cv-arrow' + (a.kind === "async" ? " async" : "") +
      '" data-canvas-arrow="' + esc(a.id) + '">' +
      '<line class="cv-arrow-hit" x1="' + g.x1 + '" y1="' + g.y1 + '" x2="' + g.x2 +
      '" y2="' + g.y2 + '" ' + act("arrow-del", a.id) + "><title>Remove arrow " +
      esc(from.label) + " to " + esc(to.label) + "</title></line>" +
      '<line class="cv-arrow-line" x1="' + g.x1 + '" y1="' + g.y1 + '" x2="' + g.x2 +
      '" y2="' + g.y2 + '" marker-end="url(#cv-arrow)"/>' +
      (a.kind === "async"
        ? '<text class="cv-arrow-label" x="' + g.mx + '" y="' + (g.my - 6) + '">async</text>'
        : "") + "</g>";
  });
  design.boxes.forEach(function (b) {
    var item = paletteItem(b.type) || paletteItem("note");
    var sel = session.canvasSel === b.id, from = session.canvasFrom === b.id;
    var lines = labelLines(b.label);
    h += '<g class="cv-box cv-tone-' + item.tone + (sel ? " sel" : "") + (from ? " from" : "") +
      '" data-canvas-box="' + esc(b.id) + '" tabindex="0" role="button" aria-pressed="' + sel +
      '" aria-label="' + esc(b.label) + ", " + esc(item.label) +
      '. Press Enter to select, arrow keys to move, Delete to remove." transform="translate(' +
      b.x + "," + b.y + ')">' +
      '<rect class="cv-box-rect" width="' + BOX_W + '" height="' + BOX_H + '" rx="14"/>' +
      '<text class="cv-box-type" x="' + BOX_W / 2 + '" y="20">' + esc(item.label) + "</text>";
    lines.forEach(function (line, i) {
      h += '<text class="cv-box-label" x="' + BOX_W / 2 + '" y="' +
        (lines.length === 1 ? 44 : 38 + i * 17) + '">' + esc(line) + "</text>";
    });
    h += "</g>";
  });
  if (!design.boxes.length)
    h += '<text class="cv-empty" x="' + CANVAS_W / 2 + '" y="' + CANVAS_H / 2 +
      '">Tap a part below to add your first box</text>';
  return h + "</svg>";
}
function templatePickerHTML() {
  var h = '<div class="st-sub">Start from a prompt (a starting point, not a model answer)</div>' +
    '<div class="st-palette" role="group" aria-label="New design templates">';
  TEMPLATES.forEach(function (t) {
    h += '<button class="st-chip" ' + act("new", t.id) + ">" + esc(t.label) + "</button>";
  });
  return h + "</div>";
}
function selectedHTML(design) {
  var b = boxById(design, session.canvasSel);
  if (session.canvasFrom) {
    var from = boxById(design, session.canvasFrom);
    return '<div class="panelcard cv-panel"><h3>Connect ' +
      esc(from ? from.label : "") + " to…</h3>" +
      '<p class="small">Tap the target box in the diagram, or pick it here.</p>' +
      '<div class="st-palette" role="group" aria-label="Connect to">' +
      design.boxes.filter(function (x) { return x.id !== session.canvasFrom; })
        .map(function (x) {
          return '<button class="st-chip" ' + act("connect-to", x.id) + ">" +
            esc(x.label) + "</button>";
        }).join("") +
      '<button class="st-chip" ' + act("connect-cancel") + ">Cancel</button></div></div>";
  }
  if (!b) return '<p class="q-hint cv-hint">Tap a box to rename, connect, duplicate or delete it. Drag to move it.</p>';
  var item = paletteItem(b.type) || paletteItem("note");
  var h = '<div class="panelcard cv-panel"><h3>' + esc(item.label) + "</h3>" +
    '<label class="st-field"><span>Label</span><input class="st-in cv-label-in" type="text" ' +
    'maxlength="' + LABEL_MAX + '" data-canvas-label="' + esc(b.id) + '" value="' +
    esc(b.label) + '" aria-label="Box label"></label>' +
    '<div class="st-palette">' +
    '<button class="st-chip" ' + act("connect-from", b.id) + ">Connect from here</button>" +
    '<button class="st-chip" ' + act("duplicate", b.id) + ">Duplicate</button>" +
    '<button class="st-chip" ' + act("delete-box", b.id) + ">Delete box</button>";
  if (item.term)
    h += '<button class="st-chip" data-act="term" data-term="' + esc(item.term) +
      '" aria-expanded="false">What is a ' + esc(item.label.toLowerCase()) + "?</button>";
  return h + "</div></div>";
}
function arrowsHTML(design) {
  if (!design.arrows.length) return "";
  var h = '<div class="st-sub">Arrows</div><ul class="st-list st-links">';
  design.arrows.forEach(function (a) {
    var from = boxById(design, a.from), to = boxById(design, a.to);
    h += "<li><span>" + esc(from ? from.label : a.from) + " → " +
      esc(to ? to.label : a.to) + " (" + a.kind + ')</span><span class="cv-arrow-btns">' +
      '<button class="st-chip cv-mini" ' + act("arrow-kind", a.id) +
      ' aria-label="Make arrow ' + esc(from ? from.label : "") + " to " +
      esc(to ? to.label : "") + (a.kind === "async" ? " sync" : " async") + '">' +
      (a.kind === "async" ? "Make sync" : "Make async") + "</button>" +
      '<button class="st-x" ' + act("arrow-del", a.id) + ' aria-label="Remove arrow ' +
      esc(from ? from.label : "") + " to " + esc(to ? to.label : "") + '">✕</button></span></li>';
  });
  return h + "</ul>";
}

export function renderCanvas(opt) {
  opt = opt || {};
  mascotHide();
  session.view = "canvas";
  var designs = (S.canvas && S.canvas.designs) || [];
  var design = currentDesign();
  if (design && !session.canvasDraft) session.canvasId = design.id;
  var uc = "var(--u11)";
  var h = topBar() +
    '<div class="lhead" style="--uc:' + uc + '"><div class="wrap lheadin">' +
      '<button class="iconbtn" data-act="home" aria-label="Back to course">' + ic("back") + "</button>" +
      '<div class="who"><b>Free canvas</b><span>Design studio · practice</span></div>' +
      '<span class="stepcount">' + designs.length + " / " + MAX_DESIGNS + " saved</span>" +
    "</div></div>";
  h += noticeBar() + '<div class="wrap lbody" style="--uc:' + uc + '">';
  h += '<h1 class="ltitle cv-title">Draw your own system</h1>';
  h += '<div class="st-brief-row">' + inlineMascot("think", "studio-nodo") +
    '<div class="lshort">No stages, no score, no hearts: ' +
    "just boxes, arrows and your notes, saved in this browser.</div></div>";

  if (session.canvasDraft) {
    h += '<div class="panelcard cv-panel"><h3>Shared design</h3>' +
      '<p class="small">Someone shared this design with you. It is not saved yet, ' +
      "and your own designs are untouched.</p><div class=\"st-palette\">" +
      '<button class="st-chip on" ' + act("save-shared") + ">Save a copy</button>" +
      '<button class="st-chip" ' + act("discard-shared") + ">Discard</button></div></div>";
  }
  if (designs.length || session.canvasDraft) {
    h += '<div class="st-palette cv-designs" role="group" aria-label="Your designs">';
    designs.forEach(function (d) {
      var on = !session.canvasDraft && design && d.id === design.id;
      h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("open", d.id) +
        ' aria-pressed="' + on + '">' + esc(d.title) + "</button>";
    });
    h += '<button class="st-chip" ' + act("new-menu") + ' aria-expanded="' +
      !!session.canvasNew + '">+ New design</button></div>';
  }
  if (!design || session.canvasNew) h += templatePickerHTML();
  if (!design) {
    h += '<p class="q-hint">Pick a prompt above to start your first design.</p></div>';
    app.innerHTML = h;
    measureTop();
    if (!opt.keepScroll) window.scrollTo(0, 0);
    focusAfterRender("main");
    return true;
  }

  h += '<label class="st-field"><span>Title</span><input class="st-in cv-title-in" type="text" ' +
    'maxlength="' + TITLE_MAX + '" data-canvas="title" value="' + esc(design.title) +
    '" aria-label="Design title"></label>';
  h += '<div class="diagram cv-diagram"><div class="dg-hd"><span class="ch">Your design</span>' +
    '<span class="small">' + design.boxes.length + " / " + MAX_BOXES + " boxes</span></div>" +
    svgHTML(design) + "</div>";
  h += '<div class="st-palette" role="group" aria-label="Add a part">';
  PALETTE.forEach(function (p) {
    h += '<button class="st-chip" ' + act("add", p.type) +
      (design.boxes.length >= MAX_BOXES ? " disabled" : "") + ">+ " + esc(p.label) + "</button>";
  });
  h += "</div>";
  h += selectedHTML(design);
  h += arrowsHTML(design);
  h += '<label class="st-field"><span>Notes: requirements, estimates, trade-offs</span>' +
    '<textarea class="st-in st-note cv-notes" data-canvas="notes" rows="6" maxlength="' +
    NOTES_MAX + '" aria-label="Design notes" placeholder="Requirements: …">' +
    esc(design.notes) + "</textarea></label>";
  h += '<div class="st-sub">Self-check</div><div class="st-palette st-checks" role="group" aria-label="Self check">';
  CHECKLIST.forEach(function (c) {
    var on = design.checks.indexOf(c.id) >= 0;
    h += '<button class="st-chip' + (on ? " on" : "") + '" ' + act("check", c.id) +
      ' aria-pressed="' + on + '">' + (on ? "✓ " : "") + esc(c.label) + "</button>";
  });
  h += "</div>";
  h += '<div class="st-palette"><button class="st-chip" data-act="opennapkin">' +
    "Open the napkin-math calculator for the estimates</button></div>";
  h += '<div class="st-palette cv-share">' +
    '<button class="btn ghost" ' + act("copy-outline") + ">Copy outline</button>" +
    '<button class="btn ghost" ' + act("copy-link") + ">Copy share link</button>" +
    (session.canvasDraft ? "" :
      '<button class="btn ghost cv-danger" ' + act("delete-design") + ">Delete design</button>") +
    "</div>";
  h += '<p class="small">Autosaved in this browser and included in Export progress. ' +
    "A share link carries the whole design in the URL; opening one never overwrites your saved designs.</p>";
  h += "</div>";
  var scrollY = opt.keepScroll ? window.scrollY : 0;
  app.innerHTML = h;
  measureTop();
  window.scrollTo(0, scrollY);
  bindDrag(design);
  /* Connect mode: the panel that starts it sits below the diagram, so
     bring the diagram back into view for the target tap. scroll-margin
     in CSS keeps it clear of the sticky bars. */
  if (opt.scrollDiagram) {
    var diagram = app.querySelector(".cv-diagram");
    if (diagram && diagram.scrollIntoView) {
      var reduced = !!(window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      diagram.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
  }
  if (session.canvasFocus) {
    var el = app.querySelector('[data-canvas-box="' + session.canvasFocus + '"]');
    session.canvasFocus = null;
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  } else if (!opt.keepScroll) focusAfterRender("main");
  return true;
}

/* Pointer drag: move the group (and its arrow ends) in the DOM while
   dragging, commit once on release. A press without movement is a tap:
   select, or complete a pending connection. */
function bindDrag(design) {
  var svg = app.querySelector(".cv-svg");
  if (!svg) return;
  svg.querySelectorAll("[data-canvas-box]").forEach(function (g) {
    g.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      var id = g.getAttribute("data-canvas-box");
      var box = boxById(design, id);
      if (!box) return;
      var rect = svg.getBoundingClientRect();
      var scaleX = CANVAS_W / rect.width, scaleY = CANVAS_H / rect.height;
      var startX = e.clientX, startY = e.clientY, moved = false;
      var origX = box.x, origY = box.y, curX = origX, curY = origY;
      try { g.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
      function onMove(ev) {
        var dx = (ev.clientX - startX) * scaleX, dy = (ev.clientY - startY) * scaleY;
        if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 6) moved = true;
        if (!moved) return;
        curX = Math.max(0, Math.min(CANVAS_W - BOX_W, origX + dx));
        curY = Math.max(0, Math.min(CANVAS_H - BOX_H, origY + dy));
        g.setAttribute("transform", "translate(" + curX + "," + curY + ")");
        /* Follow with the arrow ends touching this box. */
        var preview = JSON.parse(JSON.stringify(design));
        preview.boxes.forEach(function (b) { if (b.id === id) { b.x = curX; b.y = curY; } });
        preview.arrows.forEach(function (a) {
          if (a.from !== id && a.to !== id) return;
          var ag = app.querySelector('[data-canvas-arrow="' + a.id + '"]');
          var geom = arrowGeom(preview, a);
          if (!ag || !geom) return;
          ag.querySelectorAll("line").forEach(function (line) {
            line.setAttribute("x1", geom.x1); line.setAttribute("y1", geom.y1);
            line.setAttribute("x2", geom.x2); line.setAttribute("y2", geom.y2);
          });
          var label = ag.querySelector(".cv-arrow-label");
          if (label) { label.setAttribute("x", geom.mx); label.setAttribute("y", geom.my - 6); }
        });
        ev.preventDefault();
      }
      function onUp(ev) {
        g.removeEventListener("pointermove", onMove);
        g.removeEventListener("pointerup", onUp);
        g.removeEventListener("pointercancel", onUp);
        if (session.canvasDragDone)
          session.canvasDragDone(id, moved, Math.round(curX), Math.round(curY));
      }
      g.addEventListener("pointermove", onMove);
      g.addEventListener("pointerup", onUp);
      g.addEventListener("pointercancel", onUp);
    });
  });
}
