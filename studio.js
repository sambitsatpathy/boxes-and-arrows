/* Design studio logic (R8): pure functions, no DOM and no app state, so node:test can
   drive them. A "run" is one learner's attempt at one brief:
     { stage, a: {requirements:[ids], numbers:{id:n}, boxes:{nodes:[ids], links:[[from,to]]},
                  bottleneck:i, tradeoffs:i, failure:i},
       c: {stageId:true}, reflect:[bool], done }
   `c` marks a stage as committed: it is then read-only and shows its check. */
export const STAGES = ["requirements", "numbers", "boxes", "bottleneck", "tradeoffs", "failure", "compare"];
export const STAGE_LABEL = {
  requirements: "Requirements", numbers: "Numbers", boxes: "Boxes", bottleneck: "Bottleneck",
  tradeoffs: "Trade-offs", failure: "Failure", compare: "Compare"
};
export const RANK_N = 3;
export const NUMBER_FACTOR = 3;
export const STUDIO_XP = 30;
/* The blank brief's one-liner lives here, outside the progress save, so it is never exported. */
export const NOTE_KEY = "boxes-and-arrows-studio-note";
export const NOTE_MIN = 8;
export const NOTE_MAX = 140;

export function emptyRun() { return { stage: 0, a: {}, c: {}, reflect: [], done: false }; }
export function isChoice(id) { return id === "bottleneck" || id === "tradeoffs" || id === "failure"; }

/* "12,000", "12000", "12k", "1.5m", " 40 " -> number; anything else -> NaN. */
export function parseNum(text) {
  const t = String(text == null ? "" : text).trim().toLowerCase().replace(/[,\s_]/g, "");
  const m = /^(\d+(?:\.\d+)?|\.\d+)([kmb]?)$/.exec(t);
  if (!m) return NaN;
  const mult = { "": 1, k: 1e3, m: 1e6, b: 1e9 }[m[2]];
  return parseFloat(m[1]) * mult;
}

/* ---------- requirements: pick RANK_N promises ---------- */
export function toggleRank(ids, id) {
  const cur = (ids || []).slice(), i = cur.indexOf(id);
  if (i >= 0) { cur.splice(i, 1); return cur; }
  if (cur.length >= RANK_N) return cur;
  cur.push(id);
  return cur;
}
export function scoreRank(stage, ids) {
  const ref = stage.ref, chosen = ids || [];
  return {
    hit: ref.filter((r) => chosen.indexOf(r) >= 0),
    missed: ref.filter((r) => chosen.indexOf(r) < 0),
    extra: chosen.filter((c) => ref.indexOf(c) < 0)
  };
}

/* ---------- numbers: a hit is within a factor of NUMBER_FACTOR ---------- */
export function numberHit(ref, value) {
  if (!(value > 0) || !isFinite(value)) return false;
  return value >= ref / NUMBER_FACTOR && value <= ref * NUMBER_FACTOR;
}
export function scoreNumbers(stage, values) {
  const v = values || {};
  const rows = stage.fields.map((f) => {
    const n = v[f.id];
    const close = numberHit(f.ref, n) && n >= f.ref * 0.75 && n <= f.ref * 1.34;
    return { id: f.id, value: n, ref: f.ref, ok: numberHit(f.ref, n), close: close };
  });
  return { rows: rows, hit: rows.filter((r) => r.ok).length, total: rows.length };
}

/* ---------- boxes: place parts, draw arrows ---------- */
const pairKey = (a, b) => (a < b ? a + ">" + b : b + ">" + a);
export function toggleNode(boxes, id) {
  const nodes = (boxes && boxes.nodes ? boxes.nodes : []).slice();
  let links = (boxes && boxes.links ? boxes.links : []).map((l) => l.slice());
  const i = nodes.indexOf(id);
  if (i >= 0) {
    nodes.splice(i, 1);
    links = links.filter((l) => l[0] !== id && l[1] !== id);
  } else nodes.push(id);
  return { nodes: nodes, links: links };
}
/* Tapping a second box toggles the arrow between the two (first tap = from). */
export function toggleLink(boxes, from, to) {
  const nodes = (boxes && boxes.nodes ? boxes.nodes : []).slice();
  let links = (boxes && boxes.links ? boxes.links : []).map((l) => l.slice());
  if (from === to || nodes.indexOf(from) < 0 || nodes.indexOf(to) < 0) return { nodes: nodes, links: links };
  const k = pairKey(from, to), before = links.length;
  links = links.filter((l) => pairKey(l[0], l[1]) !== k);
  if (links.length === before) links.push([from, to]);
  return { nodes: nodes, links: links };
}
export function scoreBoxes(stage, boxes) {
  const nodes = (boxes && boxes.nodes) || [], links = (boxes && boxes.links) || [];
  const need = stage.palette.filter((p) => p.role === "need");
  const keys = links.map((l) => pairKey(l[0], l[1]));
  const label = (id) => { const p = stage.palette.find((x) => x.id === id); return p ? p.label : id; };
  const missingLinks = stage.links.filter((l) => keys.indexOf(pairKey(l[0], l[1])) < 0);
  return {
    boxesHit: need.filter((p) => nodes.indexOf(p.id) >= 0).length,
    boxesTotal: need.length,
    missingBoxes: need.filter((p) => nodes.indexOf(p.id) < 0),
    linksHit: stage.links.length - missingLinks.length,
    linksTotal: stage.links.length,
    missingLinks: missingLinks.map((l) => ({ from: l[0], to: l[1], text: label(l[0]) + " ↔ " + label(l[1]) })),
    extras: stage.palette.filter((p) => p.role !== "need" && nodes.indexOf(p.id) >= 0),
    /* arrows between two parts the reference does not connect */
    extraLinks: links.filter((l) => !stage.links.some((r) => pairKey(r[0], r[1]) === pairKey(l[0], l[1])))
      .map((l) => ({ from: l[0], to: l[1], text: label(l[0]) + " ↔ " + label(l[1]) }))
  };
}
/* The learner's drawing as a scene for diagramSVG: the crowd, the chosen parts, their arrows. */
export function buildScene(brief, boxes) {
  const stage = brief.stages.boxes, nodes = (boxes && boxes.nodes) || [], links = (boxes && boxes.links) || [];
  const users = { k: "users", type: "crowd", x0: -4.5, x1: 4.5, y0: -22, y1: -17, count: 12, label: stage.crowd || "people using it" };
  const entities = [users];
  stage.palette.forEach((p) => {
    if (nodes.indexOf(p.id) < 0) return;
    entities.push(Object.assign({ k: p.id, tags: [] }, p.ent));
  });
  const out = [];
  const entry = stage.entry || "app";
  if (nodes.indexOf(entry) >= 0) out.push({ from: "users", to: entry, heads: "both" });
  links.forEach((l) => out.push({ from: l[0], to: l[1], heads: "both" }));
  return { entities: entities, links: out };
}

/* ---------- choices ---------- */
export function scoreChoice(stage, i) {
  const c = stage.choices[i];
  return { ok: !!(c && c.ok), picked: c || null, right: stage.choices.find((x) => x.ok) || null };
}

/* ---------- a whole run ---------- */
export function canCommit(brief, stageId, run, draft) {
  const a = run.a || {};
  if (stageId === "requirements") return (a.requirements || []).length === RANK_N;
  if (stageId === "numbers") {
    const d = draft || {};
    return brief.stages.numbers.fields.every((f) => parseNum(d[f.id]) > 0);
  }
  if (stageId === "boxes") return !!(a.boxes && a.boxes.nodes && a.boxes.nodes.length);
  return false;
}
export function stageScore(brief, stageId, run) {
  const a = run.a || {}, st = brief.stages[stageId];
  if (stageId === "requirements") { const s = scoreRank(st, a.requirements); return { got: s.hit.length, of: st.ref.length }; }
  if (stageId === "numbers") { const s = scoreNumbers(st, a.numbers); return { got: s.hit, of: s.total }; }
  if (stageId === "boxes") { const s = scoreBoxes(st, a.boxes); return { got: s.boxesHit + s.linksHit, of: s.boxesTotal + s.linksTotal }; }
  if (isChoice(stageId)) return { got: a[stageId] != null && scoreChoice(st, a[stageId]).ok ? 1 : 0, of: 1 };
  return { got: 0, of: 0 };
}
export function runSummary(brief, run) {
  let got = 0, of = 0;
  STAGES.slice(0, 6).forEach((id) => { const s = stageScore(brief, id, run); got += s.got; of += s.of; });
  return { got: got, of: of };
}
/* The furthest stage the learner may stand on: committed stages unlock the next one. */
export function maxStage(run) {
  let n = 0;
  while (n < STAGES.length - 1 && run.c && run.c[STAGES[n]]) n++;
  return n;
}

/* Blank brief: ticks out of every generic checklist item. */
export function blankSummary(blank, run) {
  let got = 0, of = 0;
  STAGES.slice(0, 6).forEach((id) => {
    const items = blank.stages[id].items, ticks = (run.checks && run.checks[id]) || [];
    of += items.length; got += items.filter((_, i) => ticks[i]).length;
  });
  return { got: got, of: of };
}
export function cleanNote(text) {
  return String(text == null ? "" : text).replace(/\s+/g, " ").trim().slice(0, NOTE_MAX);
}
