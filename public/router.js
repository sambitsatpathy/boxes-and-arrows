/* Deep links (R15): pure hash-route parsing, building and resolution.
   No DOM, no app state, so node:test can drive it. app.js owns the
   side effects (rendering, history, document.title); this module only
   decides what a hash means and whether progression allows it.

   Routes (hash routing, so any static host serves them):
     #/                      home (course map, resume scroll)
     #/lesson/<lesson-id>    a lesson, from step 1
     #/unit/<unit-id>        home scrolled to that unit
     #/exam/<unit-id>        that unit's section exam (unlocked units;
                             test-out stays an in-app action, see app.js)
     #/glossary/<term-slug>  search/glossary view on that term
     #/glossary              search/glossary view, A to Z
     #/search/<query>        search/glossary view with a query
     #/search                search/glossary view, empty query
     #/studio                home scrolled to the Design Studio section
     #/studio/<brief-id>     a studio brief
     #/studio/canvas         free practice canvas (R18, never locked)
     #/studio/canvas/<data>  canvas with a shared design encoded in <data>
     #/napkin                napkin-math calculator (R19, never locked)
     #/napkin/<data>         calculator with shared assumptions in <data>
     #/saved                 bookmarks and lesson notes (R20, never locked)
     #/review                a spaced-review round
   Anything else is "unknown": app.js lands on home and normalises. */

/* "Percentile (p99)" -> "percentile-p99", "Publish/subscribe" ->
   "publish-subscribe", "CI/CD" -> "ci-cd". Slugs are unique across the
   glossary (guarded by tests/r15.test.mjs). */
export function slugifyTerm(term) {
  return String(term == null ? "" : term)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function termBySlug(slug, glossary) {
  var want = slugifyTerm(slug);
  if (!want) return null;
  var list = glossary || [];
  for (var i = 0; i < list.length; i++) {
    if (slugifyTerm(list[i].t) === want) return list[i];
  }
  return null;
}

function dec(s) {
  try { return decodeURIComponent(s); } catch (e) { return null; }
}

/* Parse a location.hash into a route object. Never throws: malformed
   percent-encoding, extra segments and foreign hashes all come back
   as {name:"unknown"} (or home for the empty spellings). */
export function parseRoute(hash) {
  var h = String(hash == null ? "" : hash);
  if (h === "" || h === "#" || h === "#/") return { name: "home" };
  if (h.indexOf("#/") !== 0) return { name: "unknown", raw: h };
  var body = h.slice(2);
  /* "#/search?q=cache" is accepted alongside "#/search/cache". */
  var q = "";
  var qi = body.indexOf("?");
  if (qi >= 0) {
    var qs = body.slice(qi + 1);
    body = body.slice(0, qi);
    qs.split("&").forEach(function (pair) {
      var eq = pair.indexOf("=");
      if (eq > 0 && pair.slice(0, eq) === "q") {
        var v = dec(pair.slice(eq + 1).replace(/\+/g, " "));
        if (v !== null) q = v;
      }
    });
  }
  var parts = body.split("/").filter(function (p) { return p !== ""; });
  if (!parts.length) return { name: "home" };
  var head = parts[0], arg = parts.length > 1 ? dec(parts.slice(1).join("/")) : "";
  if (arg === null) return { name: "unknown", raw: h };
  if (head === "lesson" && arg && parts.length === 2) return { name: "lesson", id: arg };
  if (head === "unit" && arg && parts.length === 2) return { name: "unit", id: arg };
  if (head === "exam" && arg && parts.length === 2) return { name: "exam", id: arg };
  if (head === "studio") {
    if (parts.length === 1) return { name: "studio" };
    /* The free canvas is practice, not progression: it resolves before
       brief lookup and is never locked (R18). */
    if (parts[1] === "canvas") {
      if (parts.length === 2) return { name: "canvas" };
      if (parts.length === 3 && parts[2]) {
        var share = dec(parts[2]);
        return share === null ? { name: "unknown", raw: h }
          : { name: "canvas", share: share };
      }
      return { name: "unknown", raw: h };
    }
    if (arg && parts.length === 2) return { name: "studio", id: arg };
  }
  if (head === "glossary") {
    if (parts.length === 1) return { name: "glossary" };
    if (arg && parts.length === 2) return { name: "glossary", slug: slugifyTerm(arg) };
  }
  if (head === "search") {
    return { name: "search", query: arg || q || "" };
  }
  if (head === "napkin") {
    if (parts.length === 1) return { name: "napkin" };
    if (parts.length === 2 && parts[1]) {
      var napkinShare = dec(parts[1]);
      return napkinShare === null ? { name: "unknown", raw: h }
        : { name: "napkin", share: napkinShare };
    }
    return { name: "unknown", raw: h };
  }
  if (head === "saved" && parts.length === 1) return { name: "saved" };
  if (head === "review" && parts.length === 1) return { name: "review" };
  return { name: "unknown", raw: h };
}

/* Build the canonical hash for a route object (inverse of parseRoute). */
export function buildRoute(route) {
  if (!route || !route.name) return "#/";
  switch (route.name) {
    case "home": return "#/";
    case "lesson": return "#/lesson/" + encodeURIComponent(route.id || "");
    case "unit": return "#/unit/" + encodeURIComponent(route.id || "");
    case "exam": return "#/exam/" + encodeURIComponent(route.id || "");
    case "studio":
      return route.id ? "#/studio/" + encodeURIComponent(route.id) : "#/studio";
    case "canvas":
      return route.share ? "#/studio/canvas/" + encodeURIComponent(route.share)
        : "#/studio/canvas";
    case "glossary":
      return route.slug ? "#/glossary/" + encodeURIComponent(route.slug) : "#/glossary";
    case "search":
      return route.query ? "#/search/" + encodeURIComponent(route.query) : "#/search";
    case "napkin":
      return route.share ? "#/napkin/" + encodeURIComponent(route.share) : "#/napkin";
    case "saved": return "#/saved";
    case "review": return "#/review";
    default: return "#/";
  }
}

/* Decide what a route may do, given the course shape and progression.
   ctx: {
     units: [{id, title, lessons:[{id, title}]}],
     lessonTitle(id) -> string|null,
     unitUnlocked(ui) -> bool,
     glossary: [{t, d, l}],
     briefs: [{id, title, unlocked, lockNotice}]
   }
   Returns an action for app.js to perform:
     {type:"home"} {type:"lesson", id, ui} {type:"unit", ui}
     {type:"exam", ui} {type:"glossary", term|null}
     {type:"search", query} {type:"studio"} {type:"brief", id}
     {type:"canvas", share} (share may be undefined)
     {type:"napkin", share} (share may be undefined)
     {type:"saved"}
     {type:"review"}
     {type:"locked", ui, notice}  home scrolled to ui, notice shown;
                                  ui -1 means plain home
     {type:"unknown"}             home, hash normalised
   A locked lesson/unit/exam/brief NEVER resolves to its content:
   deep links cannot bypass the section-exam progression. */
export function resolveRoute(route, ctx) {
  ctx = ctx || {};
  var units = ctx.units || [];
  function unitIndex(id) {
    for (var i = 0; i < units.length; i++) if (units[i].id === id) return i;
    return -1;
  }
  function lessonUnit(id) {
    for (var i = 0; i < units.length; i++) {
      var ls = units[i].lessons || [];
      for (var j = 0; j < ls.length; j++) if (ls[j].id === id) return i;
    }
    return -1;
  }
  function unlockNotice(ui, what) {
    var prev = units[ui - 1];
    return what + " is in " + units[ui].title + ", which is locked. " +
      "Pass the " + (prev ? prev.title : "previous") +
      " section exam to unlock it, or test out from the course map.";
  }
  if (!route || !route.name) return { type: "unknown" };
  switch (route.name) {
    case "home": return { type: "home" };
    case "review": return { type: "review" };
    case "search": return { type: "search", query: route.query || "" };
    case "glossary": {
      if (!route.slug) return { type: "glossary", term: null };
      var g = termBySlug(route.slug, ctx.glossary);
      return g ? { type: "glossary", term: g } : { type: "unknown" };
    }
    case "canvas":
      return { type: "canvas", share: route.share };
    case "napkin":
      return { type: "napkin", share: route.share };
    case "saved":
      return { type: "saved" };
    case "studio": {
      if (!route.id) return { type: "studio" };
      var briefs = ctx.briefs || [], b = null;
      for (var i = 0; i < briefs.length; i++) if (briefs[i].id === route.id) b = briefs[i];
      if (!b) return { type: "unknown" };
      if (!b.unlocked) {
        return { type: "locked", ui: -1, studio: true, title: b.title,
          notice: b.lockNotice || ("“" + b.title + "” is locked for now.") };
      }
      return { type: "brief", id: b.id, title: b.title };
    }
    case "unit": {
      var ui = unitIndex(route.id);
      if (ui < 0) return { type: "unknown" };
      if (!ctx.unitUnlocked(ui)) {
        return { type: "locked", ui: ui, title: units[ui].title,
          notice: unlockNotice(ui, "“" + units[ui].title + "”") };
      }
      return { type: "unit", ui: ui, title: units[ui].title };
    }
    case "exam": {
      var ei = unitIndex(route.id);
      if (ei < 0) return { type: "unknown" };
      if (!ctx.unitUnlocked(ei)) {
        return { type: "locked", ui: ei, title: units[ei].title + " exam",
          notice: unlockNotice(ei, "The " + units[ei].title + " exam") };
      }
      return { type: "exam", ui: ei, title: units[ei].title };
    }
    case "lesson": {
      var li = lessonUnit(route.id);
      if (li < 0) return { type: "unknown" };
      var title = ctx.lessonTitle ? ctx.lessonTitle(route.id) : null;
      if (!ctx.unitUnlocked(li)) {
        return { type: "locked", ui: li, title: title || route.id,
          notice: unlockNotice(li, "“" + (title || route.id) + "”") };
      }
      return { type: "lesson", id: route.id, ui: li, title: title };
    }
    default: return { type: "unknown" };
  }
}

/* Document title per resolved action, for history/share niceness. */
export function routeTitle(action) {
  var base = "Boxes & Arrows — System Design";
  if (!action) return base;
  switch (action.type) {
    case "lesson": return action.title ? action.title + " · Boxes & Arrows" : base;
    case "unit": return action.title ? action.title + " · Boxes & Arrows" : base;
    case "exam": return action.title ? action.title + " exam · Boxes & Arrows" : base;
    case "glossary":
      return action.term ? action.term.t + " · Glossary · Boxes & Arrows"
        : "Glossary · Boxes & Arrows";
    case "search":
      return action.query ? "Search: " + action.query + " · Boxes & Arrows"
        : "Search and glossary · Boxes & Arrows";
    case "studio": return "Design studio · Boxes & Arrows";
    case "canvas": return "Free canvas · Design studio · Boxes & Arrows";
    case "napkin": return "Napkin math · Boxes & Arrows";
    case "saved": return "Saved · Boxes & Arrows";
    case "brief": return action.title ? action.title + " · Design studio · Boxes & Arrows" : base;
    case "review": return "Review · Boxes & Arrows";
    /* Locked keeps the destination's name: the hash still points at it,
       so history/share text should say what the link was for. */
    case "locked":
      return action.title ? action.title + " (locked) · Boxes & Arrows" : base;
    default: return base;
  }
}
