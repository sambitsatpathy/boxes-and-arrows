/* Free practice canvas (R18): pure design state, templates, share
   encoding and text outline. No DOM and no app state, so node:test can
   drive it. A design is the learner's own boxes-and-arrows sketch:
     { id, title, notes, boxes:[{id,type,label,x,y}],
       arrows:[{id,from,to,kind:"sync"|"async"}], checks:[ids], updated }
   Coordinates live in a fixed 720x480 space; render/canvas.js scales
   that to the screen. Nothing here is graded: no XP, no hearts, no
   reference answer. Persistence is S.canvas (additive, cleaned by
   cleanCanvasState in storage.js via this module). */

export const CANVAS_W = 720;
export const CANVAS_H = 480;
export const BOX_W = 150;
export const BOX_H = 64;
export const MAX_DESIGNS = 24;
export const MAX_BOXES = 40;
export const MAX_ARROWS = 80;
export const TITLE_MAX = 80;
export const LABEL_MAX = 40;
export const NOTES_MAX = 2000;
export const SHARE_MAX = 12000; /* characters of base64url payload */

/* Palette in course vocabulary. `term` names a glossary entry where one
   exists, so the view can offer its definition; `tone` picks a unit
   accent family in styles.css (.cv-tone-*). */
export const PALETTE = [
  { type: "client", label: "Client", tone: "edge" },
  { type: "cdn", label: "CDN", tone: "edge", term: "CDN" },
  { type: "load-balancer", label: "Load balancer", tone: "edge", term: "Load balancer" },
  { type: "rate-limiter", label: "Rate limiter", tone: "edge", term: "Rate limiting" },
  { type: "api-server", label: "API server", tone: "app" },
  { type: "worker", label: "Worker", tone: "app" },
  { type: "cache", label: "Cache", tone: "data", term: "Cache" },
  { type: "database", label: "Database", tone: "data" },
  { type: "object-storage", label: "Object storage", tone: "data" },
  { type: "search-index", label: "Search index", tone: "data" },
  { type: "queue", label: "Queue", tone: "async", term: "Message queue" },
  { type: "note", label: "Note", tone: "note" }
];
export function paletteItem(type) {
  for (var i = 0; i < PALETTE.length; i++) if (PALETTE[i].type === type) return PALETTE[i];
  return null;
}

/* Self-check prompts, mirroring the studio stages. Tickable, ungraded. */
export const CHECKLIST = [
  { id: "requirements", label: "Requirements: what must it do, and what may it skip?" },
  { id: "estimates", label: "Estimates: users, requests per second, storage" },
  { id: "api", label: "API: the few calls clients make" },
  { id: "data-model", label: "Data model: what is stored where, and why" },
  { id: "bottlenecks", label: "Bottlenecks: which box breaks first as it grows?" },
  { id: "failure", label: "Failure modes: what happens when a box dies?" }
];

/* Starting points. A template prefills a title, thinking prompts and a
   few starter boxes to rearrange; it is a prompt, not a model answer. */
export const TEMPLATES = [
  { id: "blank", label: "Blank", title: "Untitled design",
    notes: "Requirements:\nEstimates:\nTrade-offs:", boxes: [], arrows: [] },
  { id: "url-shortener", label: "URL shortener", title: "URL shortener",
    notes: "Requirements: shorten a long URL, redirect fast, links do not expire.\n" +
      "Estimates: reads vs writes per day? How many links after 5 years?\n" +
      "Trade-offs: where do redirects get cached? Who hands out unique codes?",
    boxes: [
      { type: "client", label: "Client", x: 24, y: 208 },
      { type: "api-server", label: "API server", x: 248, y: 208 },
      { type: "cache", label: "Cache", x: 472, y: 104 },
      { type: "database", label: "Link store", x: 472, y: 312 }
    ],
    arrows: [[0, 1, "sync"], [1, 2, "sync"], [1, 3, "sync"]] },
  { id: "chat-app", label: "Chat app", title: "Chat app",
    notes: "Requirements: one-to-one and group messages, delivered in order, offline catch-up.\n" +
      "Estimates: messages per second at peak? How long is history kept?\n" +
      "Trade-offs: how does a message reach a phone that is offline?",
    boxes: [
      { type: "client", label: "Client", x: 24, y: 208 },
      { type: "api-server", label: "Gateway", x: 248, y: 208 },
      { type: "queue", label: "Message queue", x: 472, y: 104 },
      { type: "database", label: "Message store", x: 472, y: 312 }
    ],
    arrows: [[0, 1, "sync"], [1, 2, "async"], [1, 3, "sync"]] },
  { id: "news-feed", label: "News feed", title: "News feed",
    notes: "Requirements: post, follow, and read a ranked feed that feels instant.\n" +
      "Estimates: posts vs feed reads per day? Followers for the biggest account?\n" +
      "Trade-offs: build feeds on write, on read, or both?",
    boxes: [
      { type: "client", label: "Client", x: 24, y: 208 },
      { type: "load-balancer", label: "Load balancer", x: 224, y: 208 },
      { type: "api-server", label: "API server", x: 424, y: 208 },
      { type: "cache", label: "Feed cache", x: 548, y: 56 },
      { type: "database", label: "Posts + follows", x: 548, y: 360 }
    ],
    arrows: [[0, 1, "sync"], [1, 2, "sync"], [2, 3, "sync"], [2, 4, "sync"]] },
  { id: "file-storage", label: "File storage", title: "File storage",
    notes: "Requirements: upload, download and share files; sync across devices.\n" +
      "Estimates: average file size? Uploads per day? Total bytes stored?\n" +
      "Trade-offs: what travels through your servers, and what goes direct?",
    boxes: [
      { type: "client", label: "Client", x: 24, y: 208 },
      { type: "api-server", label: "API server", x: 248, y: 104 },
      { type: "object-storage", label: "Object storage", x: 472, y: 208 },
      { type: "database", label: "Metadata DB", x: 248, y: 312 }
    ],
    arrows: [[0, 1, "sync"], [0, 2, "sync"], [1, 3, "sync"], [1, 2, "async"]] }
];
export function templateById(id) {
  for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
  return TEMPLATES[0];
}

function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function cleanText(v, max) {
  return String(v == null ? "" : v).replace(/\r\n?/g, "\n").slice(0, max);
}
function cleanId(v) {
  return typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,39}$/i.test(v) ? v : null;
}
export function clampBoxPos(x, y) {
  return {
    x: Math.round(clamp(typeof x === "number" && isFinite(x) ? x : 24, 0, CANVAS_W - BOX_W)),
    y: Math.round(clamp(typeof y === "number" && isFinite(y) ? y : 24, 0, CANVAS_H - BOX_H))
  };
}

/* Repair one design from storage, import or a share link. Unknown box
   types become notes, dangling arrows and duplicate ids are dropped,
   text and counts are capped. Returns null only for non-objects. */
export function cleanDesign(raw, fallbackId) {
  if (!isObj(raw)) return null;
  var boxes = [], seen = {};
  (Array.isArray(raw.boxes) ? raw.boxes : []).slice(0, MAX_BOXES).forEach(function (b, i) {
    if (!isObj(b)) return;
    var id = cleanId(b.id) || ("b" + (i + 1));
    if (seen[id]) id = id + "-" + (i + 1);
    if (seen[id]) return;
    seen[id] = true;
    var item = paletteItem(b.type) || paletteItem("note");
    var pos = clampBoxPos(b.x, b.y);
    boxes.push({ id: id, type: item.type,
      label: cleanText(b.label, LABEL_MAX).replace(/\s+/g, " ").trim() || item.label,
      x: pos.x, y: pos.y });
  });
  var arrows = [], seenArrow = {};
  (Array.isArray(raw.arrows) ? raw.arrows : []).slice(0, MAX_ARROWS).forEach(function (a, i) {
    if (!isObj(a) || !seen[a.from] || !seen[a.to] || a.from === a.to) return;
    var key = a.from + ">" + a.to;
    if (seenArrow[key]) return;
    seenArrow[key] = true;
    arrows.push({ id: cleanId(a.id) || ("a" + (i + 1)), from: a.from, to: a.to,
      kind: a.kind === "async" ? "async" : "sync" });
  });
  var checkIds = CHECKLIST.map(function (c) { return c.id; });
  return {
    id: cleanId(raw.id) || cleanId(fallbackId) || "design",
    title: cleanText(raw.title, TITLE_MAX).replace(/\s+/g, " ").trim() || "Untitled design",
    notes: cleanText(raw.notes, NOTES_MAX),
    boxes: boxes, arrows: arrows,
    checks: (Array.isArray(raw.checks) ? raw.checks : [])
      .filter(function (c) { return checkIds.indexOf(c) >= 0; }),
    updated: typeof raw.updated === "number" && isFinite(raw.updated) ? raw.updated : 0
  };
}

/* The S.canvas field: {designs:[...], lastId}. Additive to the v3 save. */
export function cleanCanvasState(raw) {
  var out = { designs: [], lastId: null };
  if (!isObj(raw) || !Array.isArray(raw.designs)) return out;
  var seen = {};
  raw.designs.slice(0, MAX_DESIGNS).forEach(function (d, i) {
    var clean = cleanDesign(d, "design-" + (i + 1));
    if (!clean || seen[clean.id]) return;
    seen[clean.id] = true;
    out.designs.push(clean);
  });
  out.lastId = seen[raw.lastId] ? raw.lastId
    : (out.designs.length ? out.designs[0].id : null);
  return out;
}

/* Merge two canvas states (import, or a shared copy joining saved
   work): union by id, the newer `updated` wins, cap kept. Pure. */
export function mergeCanvasState(a, b) {
  var byIdMap = {}, order = [];
  [cleanCanvasState(a), cleanCanvasState(b)].forEach(function (state) {
    state.designs.forEach(function (d) {
      if (!byIdMap[d.id]) { byIdMap[d.id] = d; order.push(d.id); }
      else if (d.updated > byIdMap[d.id].updated) byIdMap[d.id] = d;
    });
  });
  var designs = order.slice(0, MAX_DESIGNS).map(function (id) { return byIdMap[id]; });
  var lastId = null;
  [b, a].forEach(function (s) {
    if (!lastId && isObj(s) && designs.some(function (d) { return d.id === s.lastId; }))
      lastId = s.lastId;
  });
  return { designs: designs, lastId: lastId || (designs.length ? designs[0].id : null) };
}

export function newDesign(templateId, id, now) {
  var t = templateById(templateId);
  var boxes = t.boxes.map(function (b, i) {
    return { id: "b" + (i + 1), type: b.type, label: b.label, x: b.x, y: b.y };
  });
  return cleanDesign({
    id: id, title: t.title, notes: t.notes, boxes: boxes,
    arrows: t.arrows.map(function (a, i) {
      return { id: "a" + (i + 1), from: "b" + (a[0] + 1), to: "b" + (a[1] + 1), kind: a[2] };
    }),
    checks: [], updated: now || 0
  }, id);
}

/* ---------- design operations (each returns a fresh design) ---------- */
function clone(design) {
  return cleanDesign(JSON.parse(JSON.stringify(design)), design && design.id);
}
function touch(design, now) {
  if (typeof now === "number" && isFinite(now)) design.updated = now;
  return design;
}
export function boxById(design, id) {
  return (design.boxes || []).filter(function (b) { return b.id === id; })[0] || null;
}
/* Where a new box lands: the first free slot in a deterministic
   row-major grid scan, so adds never spawn on top of an existing box
   (the old count-based cascade landed on template boxes, e.g. Client).
   A small pad keeps a visible gap. If the grid is full, a finer scan
   looks for any gap; only a genuinely packed canvas falls back to the
   old cascade (clamped inside the 720x480 space). */
function overlapsBox(x, y, boxes, pad) {
  return boxes.some(function (b) {
    return x < b.x + BOX_W + pad && x + BOX_W + pad > b.x &&
      y < b.y + BOX_H + pad && y + BOX_H + pad > b.y;
  });
}
export function nextBoxPos(design) {
  var boxes = design.boxes || [];
  var xs = [24, 192, 360, 528], ys = [24, 112, 200, 288, 376];
  for (var r = 0; r < ys.length; r++)
    for (var c = 0; c < xs.length; c++)
      if (!overlapsBox(xs[c], ys[r], boxes, 8)) return { x: xs[c], y: ys[r] };
  for (var y = 0; y <= CANVAS_H - BOX_H; y += 24)
    for (var x = 0; x <= CANVAS_W - BOX_W; x += 24)
      if (!overlapsBox(x, y, boxes, 4)) return { x: x, y: y };
  var n = boxes.length;
  return clampBoxPos(36 + (n % 4) * 168, 36 + Math.floor(n / 4) * 104);
}
export function addBox(design, type, id, now) {
  var d = clone(design), item = paletteItem(type);
  if (!item || d.boxes.length >= MAX_BOXES) return d;
  var pos = nextBoxPos(d);
  d.boxes.push({ id: cleanId(id) || ("b" + Date.now().toString(36)),
    type: item.type, label: item.label, x: pos.x, y: pos.y });
  return touch(d, now);
}
export function moveBox(design, id, x, y, now) {
  var d = clone(design), b = boxById(d, id);
  if (!b) return d;
  var pos = clampBoxPos(x, y);
  b.x = pos.x; b.y = pos.y;
  return touch(d, now);
}
export function renameBox(design, id, label, now) {
  var d = clone(design), b = boxById(d, id);
  if (!b) return d;
  b.label = cleanText(label, LABEL_MAX).replace(/\s+/g, " ").trim() || b.label;
  return touch(d, now);
}
export function deleteBox(design, id, now) {
  var d = clone(design);
  d.boxes = d.boxes.filter(function (b) { return b.id !== id; });
  d.arrows = d.arrows.filter(function (a) { return a.from !== id && a.to !== id; });
  return touch(d, now);
}
export function duplicateBox(design, id, newId, now) {
  var d = clone(design), b = boxById(d, id);
  if (!b || d.boxes.length >= MAX_BOXES) return d;
  /* Land beside the original where there is room, else first free slot:
     never stacked on top of it. */
  var pos = null, offsets = [[168, 0], [-168, 0], [0, 88], [0, -88],
    [168, 88], [-168, 88], [168, -88], [-168, -88]];
  for (var i = 0; i < offsets.length && !pos; i++) {
    var cand = clampBoxPos(b.x + offsets[i][0], b.y + offsets[i][1]);
    if ((cand.x !== b.x || cand.y !== b.y) &&
        !overlapsBox(cand.x, cand.y, d.boxes, 8)) pos = cand;
  }
  if (!pos) pos = nextBoxPos(d);
  d.boxes.push({ id: cleanId(newId) || ("b" + Date.now().toString(36)),
    type: b.type, label: b.label, x: pos.x, y: pos.y });
  return touch(d, now);
}
export function addArrow(design, from, to, kind, id, now) {
  var d = clone(design);
  if (from === to || !boxById(d, from) || !boxById(d, to)) return d;
  if (d.arrows.length >= MAX_ARROWS) return d;
  if (d.arrows.some(function (a) { return a.from === from && a.to === to; })) return d;
  d.arrows.push({ id: cleanId(id) || ("a" + Date.now().toString(36)),
    from: from, to: to, kind: kind === "async" ? "async" : "sync" });
  return touch(d, now);
}
export function toggleArrowKind(design, arrowId, now) {
  var d = clone(design);
  d.arrows.forEach(function (a) {
    if (a.id === arrowId) a.kind = a.kind === "async" ? "sync" : "async";
  });
  return touch(d, now);
}
export function deleteArrow(design, arrowId, now) {
  var d = clone(design);
  d.arrows = d.arrows.filter(function (a) { return a.id !== arrowId; });
  return touch(d, now);
}
export function setDesignText(design, field, value, now) {
  var d = clone(design);
  if (field === "title")
    d.title = cleanText(value, TITLE_MAX).replace(/\s+/g, " ").trim() || d.title;
  else if (field === "notes") d.notes = cleanText(value, NOTES_MAX);
  return touch(d, now);
}
export function toggleCheck(design, checkId, now) {
  var d = clone(design), i = d.checks.indexOf(checkId);
  if (i >= 0) d.checks.splice(i, 1);
  else if (CHECKLIST.some(function (c) { return c.id === checkId; })) d.checks.push(checkId);
  return touch(d, now);
}

/* ---------- share encoding: base64url JSON in the hash ---------- */
function utf8Bytes(str) {
  if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
  var esc = unescape(encodeURIComponent(str)), bytes = new Uint8Array(esc.length);
  for (var i = 0; i < esc.length; i++) bytes[i] = esc.charCodeAt(i);
  return bytes;
}
function utf8String(bytes) {
  if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(bytes);
  var esc = "";
  bytes.forEach(function (b) { esc += String.fromCharCode(b); });
  return decodeURIComponent(escape(esc));
}
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function bytesToB64url(bytes) {
  var out = "";
  for (var i = 0; i < bytes.length; i += 3) {
    var a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)];
    if (b !== undefined) out += B64[((b & 15) << 2) | (c >> 6)];
    if (c !== undefined) out += B64[c & 63];
  }
  return out;
}
function b64urlToBytes(str) {
  var clean = String(str).replace(/=+$/, "");
  if (!/^[A-Za-z0-9_-]+$/.test(clean) || clean.length % 4 === 1) return null;
  var bytes = [], acc = 0, bits = 0;
  for (var i = 0; i < clean.length; i++) {
    acc = (acc << 6) | B64.indexOf(clean[i]); bits += 6;
    if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 255); }
  }
  return new Uint8Array(bytes);
}
/* Compact payload: short keys keep the link as small as the design. */
export function encodeShare(design) {
  var d = cleanDesign(design, design && design.id);
  if (!d) return null;
  var payload = { v: 1, t: d.title, n: d.notes,
    b: d.boxes.map(function (b) { return [b.type, b.label, b.x, b.y]; }),
    a: d.arrows.map(function (a) {
      var from = d.boxes.findIndex(function (b) { return b.id === a.from; });
      var to = d.boxes.findIndex(function (b) { return b.id === a.to; });
      return [from, to, a.kind === "async" ? 1 : 0];
    }),
    c: d.checks };
  var encoded = bytesToB64url(utf8Bytes(JSON.stringify(payload)));
  return encoded.length <= SHARE_MAX ? encoded : null;
}
/* Never throws: anything malformed, oversized or foreign is null. */
export function decodeShare(encoded) {
  if (typeof encoded !== "string" || !encoded || encoded.length > SHARE_MAX) return null;
  var bytes = b64urlToBytes(encoded);
  if (!bytes) return null;
  var payload;
  try { payload = JSON.parse(utf8String(bytes)); } catch (e) { return null; }
  if (!isObj(payload) || payload.v !== 1 || !Array.isArray(payload.b)) return null;
  var boxes = payload.b.map(function (b, i) {
    if (!Array.isArray(b)) return null;
    return { id: "b" + (i + 1), type: b[0], label: b[1], x: b[2], y: b[3] };
  }).filter(Boolean);
  var arrows = (Array.isArray(payload.a) ? payload.a : []).map(function (a, i) {
    if (!Array.isArray(a)) return null;
    return { id: "a" + (i + 1), from: "b" + (a[0] + 1), to: "b" + (a[1] + 1),
      kind: a[2] ? "async" : "sync" };
  }).filter(Boolean);
  return cleanDesign({ id: "shared", title: payload.t, notes: payload.n,
    boxes: boxes, arrows: arrows, checks: payload.c, updated: 0 }, "shared");
}

/* ---------- copy as a text outline ---------- */
export function outlineText(design) {
  var d = cleanDesign(design, design && design.id);
  if (!d) return "";
  var lines = [d.title, ""];
  if (d.notes.trim()) { lines.push(d.notes.trim(), ""); }
  lines.push("Boxes:");
  if (d.boxes.length) d.boxes.forEach(function (b) {
    var item = paletteItem(b.type);
    lines.push("- " + b.label + (item && item.label !== b.label ? " (" + item.label + ")" : ""));
  });
  else lines.push("- (none yet)");
  lines.push("", "Arrows:");
  if (d.arrows.length) d.arrows.forEach(function (a) {
    var from = boxById(d, a.from), to = boxById(d, a.to);
    lines.push("- " + (from ? from.label : a.from) + " -> " + (to ? to.label : a.to) +
      (a.kind === "async" ? " (async)" : ""));
  });
  else lines.push("- (none yet)");
  lines.push("", "Self-check:");
  CHECKLIST.forEach(function (c) {
    lines.push("- [" + (d.checks.indexOf(c.id) >= 0 ? "x" : " ") + "] " + c.label);
  });
  return lines.join("\n");
}
