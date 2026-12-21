/* Napkin-math calculator (R19): pure estimation logic. No DOM and no
   app state, so node:test can drive it. This is a teaching tool, not a
   black box: compute() returns every result with the plain-English
   working a beginner can repeat out loud in an interview. The one
   shortcut is stated wherever it is used: a day has 86,400 seconds,
   which napkin math rounds to 10^5. Units are decimal throughout
   (1 KB = 1,000 bytes), because powers of ten are the point. */

export const SECONDS_PER_DAY = 86400;
export const QPS_PER_SERVER = 5000; /* stated assumption, see workings */
export const SHARE_MAX = 512; /* characters of base64url payload */

/* The eight inputs, grouped for the view. `min`/`max` clamp typing and
   shared links alike; `slider` fields also get a range control. */
export const FIELDS = [
  { key: "dau", group: "Traffic", label: "Daily active users",
    unit: "users/day", min: 0, max: 1e10, step: 100000,
    hint: "People who show up on a typical day, not sign-ups." },
  { key: "writesPerUser", group: "Traffic", label: "Writes per user per day",
    unit: "writes", min: 0, max: 10000, step: 0.5,
    hint: "Posts, messages, uploads: anything that creates data. Fractions are fine (0.2 = one in five users)." },
  { key: "readsPerWrite", group: "Traffic", label: "Reads per write",
    unit: "reads", min: 0, max: 100000, step: 1,
    hint: "The read:write ratio. A link is written once and read many times; a message is read about once." },
  { key: "recordKB", group: "Data", label: "Average record size",
    unit: "KB", min: 0, max: 1e7, step: 0.5,
    hint: "One write, stored: a short row is ~0.5 KB, a photo ~2,000 KB (2 MB)." },
  { key: "retentionYears", group: "Data", label: "Keep data for",
    unit: "years", min: 0, max: 100, step: 1,
    hint: "How long a record lives before it can be deleted." },
  { key: "replication", group: "Data", label: "Copies of every record",
    unit: "copies", min: 1, max: 10, step: 1, slider: true,
    hint: "Replication factor: 3 copies is the usual starting point." },
  { key: "peakFactor", group: "Peak and cache", label: "Peak vs average",
    unit: "× average", min: 1, max: 100, step: 0.5, slider: true, sliderMax: 10,
    hint: "The busiest hour against the daily average. 2–5× covers most products." },
  { key: "hotSharePct", group: "Peak and cache", label: "Hot share of a day's data",
    unit: "%", min: 0, max: 100, step: 5, slider: true,
    hint: "The 80/20 rule: the slice of fresh data that gets read again and again, so it belongs in cache." }
];
export const FIELD_KEYS = FIELDS.map(function (f) { return f.key; });
function fieldByKey(key) {
  for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].key === key) return FIELDS[i];
  return null;
}

export const DEFAULT_INPUTS = {
  dau: 10000000, writesPerUser: 1, readsPerWrite: 10, recordKB: 1,
  retentionYears: 5, replication: 3, peakFactor: 3, hotSharePct: 20
};

/* Starting points, labelled as assumptions to argue with — the numbers
   are the interview move, not facts about these products. */
export const PRESETS = [
  { id: "url-shortener", label: "URL shortener",
    note: "50M users shortening 2 links a day; every link read 100 times.",
    inputs: { dau: 50000000, writesPerUser: 2, readsPerWrite: 100, recordKB: 0.5,
      retentionYears: 5, replication: 3, peakFactor: 3, hotSharePct: 20 } },
  { id: "chat-app", label: "Chat app",
    note: "100M users sending 20 messages a day; each read about twice (phone and laptop).",
    inputs: { dau: 100000000, writesPerUser: 20, readsPerWrite: 2, recordKB: 0.2,
      retentionYears: 5, replication: 3, peakFactor: 3, hotSharePct: 10 } },
  { id: "news-feed", label: "News feed",
    note: "200M users, one in two posts daily; feeds are read far more than written.",
    inputs: { dau: 200000000, writesPerUser: 0.5, readsPerWrite: 50, recordKB: 1,
      retentionYears: 3, replication: 3, peakFactor: 2.5, hotSharePct: 20 } },
  { id: "photo-sharing", label: "Photo sharing",
    note: "50M users, one in five uploads a 2 MB photo daily; each viewed 20 times.",
    inputs: { dau: 50000000, writesPerUser: 0.2, readsPerWrite: 20, recordKB: 2000,
      retentionYears: 10, replication: 3, peakFactor: 3, hotSharePct: 5 } }
];
export function presetById(id) {
  for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === id) return PRESETS[i];
  return null;
}

function isObj(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* Repair inputs from storage, a share link or a half-typed field:
   anything missing, non-numeric or absurd falls back or clamps, so the
   outputs can never be NaN or Infinity. */
export function cleanInputs(raw) {
  var out = {};
  FIELDS.forEach(function (f) {
    var v = isObj(raw) ? raw[f.key] : undefined;
    if (typeof v === "string" && v.trim() !== "") v = Number(v);
    out[f.key] = (typeof v === "number" && isFinite(v))
      ? clamp(v, f.min, f.max) : DEFAULT_INPUTS[f.key];
  });
  return out;
}

/* The S.napkin field: {inputs, preset}. Additive to the v3 save. */
export function cleanNapkinState(raw) {
  var preset = isObj(raw) && presetById(raw.preset) ? raw.preset : "custom";
  var inputs = cleanInputs(isObj(raw) ? raw.inputs : null);
  /* A named preset whose numbers no longer match is custom, whatever
     storage claims. */
  if (preset !== "custom" && !inputsEqual(inputs, presetById(preset).inputs))
    preset = "custom";
  return { inputs: inputs, preset: preset };
}
export function inputsEqual(a, b) {
  a = cleanInputs(a); b = cleanInputs(b);
  return FIELD_KEYS.every(function (k) { return a[k] === b[k]; });
}
export function presetFor(inputs) {
  for (var i = 0; i < PRESETS.length; i++)
    if (inputsEqual(inputs, PRESETS[i].inputs)) return PRESETS[i].id;
  return "custom";
}

/* ---------- human formatting (2–3 significant figures) ---------- */
function trimZeros(s) {
  return s.indexOf(".") >= 0 ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}
function sig(n) {
  if (!isFinite(n) || n === 0) return "0";
  var a = Math.abs(n);
  if (a >= 100) return trimZeros(n.toFixed(0));
  if (a >= 10) return trimZeros(n.toFixed(1));
  return trimZeros(n.toFixed(2));
}
const COUNT_UNITS = ["", "K", "M", "B", "T", "Q"];
export function fmtCount(n) {
  if (!isFinite(n)) return "0";
  var neg = n < 0, a = Math.abs(n), i = 0;
  while (a >= 1000 && i < COUNT_UNITS.length - 1) { a /= 1000; i++; }
  return (neg ? "-" : "") + sig(a) + COUNT_UNITS[i];
}
const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];
export function fmtBytes(n) {
  if (!isFinite(n) || n <= 0) return "0 B";
  var a = n, i = 0;
  while (a >= 1000 && i < BYTE_UNITS.length - 1) { a /= 1000; i++; }
  return sig(a) + " " + BYTE_UNITS[i];
}
export function fmtRate(bytesPerSec) {
  return fmtBytes(bytesPerSec) + "/s";
}
export function fmtQps(n) {
  return fmtCount(n) + " QPS";
}
/* "≈10⁵" — the magnitude an interviewer is actually checking. */
const SUPER = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export function fmtMagnitude(n) {
  if (!isFinite(n) || n <= 0) return "0";
  var e = Math.round(Math.log10(n));
  return "≈10" + String(e).split("").map(function (c) { return SUPER[c] || c; }).join("");
}
export function fmtInput(key, v) {
  if (key === "dau") return fmtCount(v);
  if (key === "recordKB") return fmtBytes(v * 1000);
  return sig(v);
}

/* ---------- the estimate itself ---------- */
export function compute(rawInputs) {
  var inp = cleanInputs(rawInputs);
  var writesDay = inp.dau * inp.writesPerUser;
  var readsDay = writesDay * inp.readsPerWrite;
  var writeQps = writesDay / SECONDS_PER_DAY;
  var readQps = readsDay / SECONDS_PER_DAY;
  var peakWriteQps = writeQps * inp.peakFactor;
  var peakReadQps = readQps * inp.peakFactor;
  var peakQps = peakWriteQps + peakReadQps;
  var recordBytes = inp.recordKB * 1000;
  var storageDay = writesDay * recordBytes;
  var storageYear = storageDay * 365;
  var storageTotal = storageYear * inp.retentionYears * inp.replication;
  var bwIn = writeQps * recordBytes;
  var bwOut = readQps * recordBytes;
  var cacheBytes = storageDay * inp.hotSharePct / 100;
  var servers = peakQps > 0 ? Math.max(1, Math.ceil(peakQps / QPS_PER_SERVER)) : 0;

  var results = {
    writesDay: writesDay, readsDay: readsDay,
    writeQps: writeQps, readQps: readQps,
    peakWriteQps: peakWriteQps, peakReadQps: peakReadQps, peakQps: peakQps,
    storageDay: storageDay, storageYear: storageYear, storageTotal: storageTotal,
    bwIn: bwIn, bwOut: bwOut,
    bwInPeak: bwIn * inp.peakFactor, bwOutPeak: bwOut * inp.peakFactor,
    cacheBytes: cacheBytes, servers: servers
  };

  var dau = fmtCount(inp.dau), wpd = sig(inp.writesPerUser),
    rpw = sig(inp.readsPerWrite), size = fmtBytes(recordBytes),
    peak = sig(inp.peakFactor);
  var sections = [
    { title: "Traffic", rows: [
      { label: "Writes per day", value: fmtCount(writesDay) + " writes/day",
        working: dau + " users × " + wpd + " writes each = " +
          fmtCount(writesDay) + " writes a day." },
      { label: "Reads per day", value: fmtCount(readsDay) + " reads/day",
        working: fmtCount(writesDay) + " writes × " + rpw + " reads per write = " +
          fmtCount(readsDay) + " reads a day." },
      { label: "Average write QPS", value: fmtQps(writeQps),
        working: "A day has 86,400 seconds — round it to 10⁵, that is the napkin move. " +
          fmtCount(writesDay) + " ÷ 86,400 ≈ " + fmtCount(writeQps) + " writes a second." },
      { label: "Average read QPS", value: fmtQps(readQps),
        working: fmtCount(readsDay) + " ÷ 86,400 ≈ " + fmtCount(readQps) +
          " reads a second (" + fmtMagnitude(readQps) + ")." },
      { label: "Peak QPS", value: fmtQps(peakQps),
        working: "Peak is " + peak + "× average: " + fmtCount(peakWriteQps) +
          " write + " + fmtCount(peakReadQps) + " read ≈ " + fmtCount(peakQps) +
          " QPS (" + fmtMagnitude(peakQps) + "). Size for the peak, not the average." }
    ] },
    { title: "Storage", rows: [
      { label: "New data per day", value: fmtBytes(storageDay) + "/day",
        working: fmtCount(writesDay) + " writes × " + size + " each = " +
          fmtBytes(storageDay) + " of new data a day." },
      { label: "New data per year", value: fmtBytes(storageYear) + "/year",
        working: fmtBytes(storageDay) + "/day × 365 ≈ " + fmtBytes(storageYear) + " a year." },
      { label: "Total stored", value: fmtBytes(storageTotal),
        working: fmtBytes(storageYear) + "/year × " + sig(inp.retentionYears) +
          " years kept × " + sig(inp.replication) + " copies = " +
          fmtBytes(storageTotal) + " (" + fmtMagnitude(storageTotal) + " bytes). " +
          "Replication is storage you pay for three times over." }
    ] },
    { title: "Bandwidth", rows: [
      { label: "In (writes)", value: fmtRate(bwIn) + " avg · " + fmtRate(results.bwInPeak) + " peak",
        working: fmtCount(writeQps) + " write QPS × " + size + " = " + fmtRate(bwIn) +
          " in on average; × " + peak + " at peak." },
      { label: "Out (reads)", value: fmtRate(bwOut) + " avg · " + fmtRate(results.bwOutPeak) + " peak",
        working: fmtCount(readQps) + " read QPS × " + size + " = " + fmtRate(bwOut) +
          " out on average, assuming a read returns about one record. " +
          "This is the number a CDN or cache has to absorb." }
    ] },
    { title: "Cache and servers", rows: [
      { label: "Cache for the hot set", value: fmtBytes(cacheBytes),
        working: "Keep the hot " + sig(inp.hotSharePct) + "% of a day's new data in memory: " +
          sig(inp.hotSharePct) + "% × " + fmtBytes(storageDay) + " ≈ " +
          fmtBytes(cacheBytes) + ". A starting guess — say the share out loud and argue with it." },
      { label: "App servers at peak", value: fmtCount(servers) + (servers === 1 ? " server" : " servers"),
        working: "Assume one app server handles ~" + fmtCount(QPS_PER_SERVER) +
          " simple requests a second (state your own number; the division is the skill). " +
          fmtCount(peakQps) + " peak QPS ÷ " + fmtCount(QPS_PER_SERVER) + " ≈ " +
          fmtCount(servers) + "." }
    ] }
  ];
  return { inputs: inp, results: results, sections: sections };
}

/* ---------- copy as a text summary ---------- */
export function summaryText(rawInputs, presetId) {
  var c = compute(rawInputs), inp = c.inputs;
  var preset = presetById(presetId);
  var lines = ["Napkin math" + (preset ? " — " + preset.label + " preset" : " — custom assumptions"),
    "", "Assumptions (argue with these):"];
  FIELDS.forEach(function (f) {
    var shown = fmtInput(f.key, inp[f.key]);
    if (f.key !== "recordKB") shown += (f.unit === "%" ? "%" : " " + f.unit);
    lines.push("- " + f.label + ": " + shown);
  });
  lines.push("", "The shortcut: a day is 86,400 seconds ≈ 10^5, so daily counts ÷ 10^5 ≈ per-second rates.");
  c.sections.forEach(function (s) {
    lines.push("", s.title + ":");
    s.rows.forEach(function (r) {
      lines.push("- " + r.label + ": " + r.value);
      lines.push("  " + r.working);
    });
  });
  lines.push("", "Round to the nearest power of ten: interviewers check the magnitude, not the digits.");
  return lines.join("\n");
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
/* Values in FIELD_KEYS order: the link stays short and readable-ish. */
export function encodeInputs(rawInputs) {
  var inp = cleanInputs(rawInputs);
  var payload = { v: 1, i: FIELD_KEYS.map(function (k) { return inp[k]; }) };
  var encoded = bytesToB64url(utf8Bytes(JSON.stringify(payload)));
  return encoded.length <= SHARE_MAX ? encoded : null;
}
/* Never throws: anything malformed, oversized or foreign is null. */
export function decodeInputs(encoded) {
  if (typeof encoded !== "string" || !encoded || encoded.length > SHARE_MAX) return null;
  var bytes = b64urlToBytes(encoded);
  if (!bytes) return null;
  var payload;
  try { payload = JSON.parse(utf8String(bytes)); } catch (e) { return null; }
  if (!isObj(payload) || payload.v !== 1 || !Array.isArray(payload.i) ||
      payload.i.length !== FIELD_KEYS.length) return null;
  var raw = {};
  for (var i = 0; i < FIELD_KEYS.length; i++) {
    if (typeof payload.i[i] !== "number" || !isFinite(payload.i[i])) return null;
    raw[FIELD_KEYS[i]] = payload.i[i];
  }
  return cleanInputs(raw);
}
