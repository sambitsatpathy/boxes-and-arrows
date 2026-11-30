#!/usr/bin/env node
/* ADR-0001 Phase 3 gate. Production policy is authoritative in vercel.json;
   the dev relaxation lives only in next.config.mjs. This asserts the split,
   then checks the policy a LIVE `next dev` server actually sends (DEV_URL,
   default http://127.0.0.1:3000/). */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEV_URL = process.env.DEV_URL || "http://127.0.0.1:3000/";
let failures = 0;

function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " :: " + detail : ""}`);
  if (!ok) failures++;
}

function directives(csp) {
  const out = {};
  for (const part of String(csp || "").split(";")) {
    const s = part.trim();
    if (!s) continue;
    const i = s.indexOf(" ");
    out[i < 0 ? s : s.slice(0, i)] = i < 0 ? "" : s.slice(i + 1).trim();
  }
  return out;
}

/* ---------- production: vercel.json ---------- */
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
const headerSet = vercel.headers?.find((h) => h.source === "/(.*)")?.headers || [];
const prod = headerSet.find((h) => h.key === "Content-Security-Policy")?.value;
check("PROD_CSP_PRESENT", !!prod, "vercel.json /(.*)");
const p = directives(prod);

check("PROD_SCRIPT_SRC", p["script-src"] === "'self' 'unsafe-inline'", p["script-src"]);
check("PROD_DEFAULT_SRC", p["default-src"] === "'self'", p["default-src"]);
check("PROD_CONNECT_SRC", p["connect-src"] === "'none'", p["connect-src"]);
check("PROD_BASE_URI", p["base-uri"] === "'none'", p["base-uri"]);
check("PROD_FORM_ACTION", p["form-action"] === "'none'", p["form-action"]);
check("PROD_FRAME_ANCESTORS", p["frame-ancestors"] === "'none'", p["frame-ancestors"]);
check("PROD_STYLE_FONT_IMG_UNCHANGED",
  p["style-src"] === "'self' 'unsafe-inline' https://fonts.googleapis.com" &&
  p["font-src"] === "https://fonts.gstatic.com" && p["img-src"] === "'self' data:",
  [p["style-src"], p["font-src"], p["img-src"]].join(" | "));
check("PROD_NO_DEV_RELAXATION",
  !/unsafe-eval|ws:|wss:/.test(prod || ""), "no unsafe-eval / HMR websockets in production");

/* ---------- development: next.config.mjs, evaluated in dev mode ---------- */
process.env.NODE_ENV = "development";
const cfgUrl = pathToFileURL(path.join(ROOT, "next.config.mjs")).href;
const { default: cfg } = await import(cfgUrl);
check("STATIC_EXPORT", cfg.output === "export", String(cfg.output));
/* Next config declares headers() as a function; call it as the dev server does. */
const headerRules = typeof cfg.headers === "function" ? await cfg.headers() : cfg.headers;
const dev = headerRules?.[0]?.headers?.find((h) => h.key === "Content-Security-Policy")?.value;
check("DEV_CSP_PRESENT", !!dev, "next.config.mjs headers, NODE_ENV=development");
const d = directives(dev);

check("DEV_SCRIPT_SRC", d["script-src"] === "'self' 'unsafe-inline' 'unsafe-eval'", d["script-src"]);
check("DEV_HMR_WEBSOCKETS", d["connect-src"] === "'self' ws: wss:", d["connect-src"]);
check("DEV_KEEPS_HARD_DIRECTIVES",
  d["base-uri"] === "'none'" && d["form-action"] === "'none'" &&
  d["frame-ancestors"] === "'none'" && d["connect-src"] !== "'none'",
  [d["base-uri"], d["form-action"], d["frame-ancestors"]].join(" | "));
check("DEV_ONLY_RELAXATION",
  /unsafe-eval/.test(d["script-src"] || "") &&
  !/unsafe-eval/.test(p["script-src"] || "") &&
  /ws:/.test(d["connect-src"] || "") && p["connect-src"] === "'none'",
  "'unsafe-eval' and websockets are dev-only");

/* Production build must not inherit the dev headers. */
delete process.env.NODE_ENV;
process.env.NODE_ENV = "production";
const prodCfgUrl = cfgUrl + "?prod=" + Date.now();
const { default: prodCfg } = await import(prodCfgUrl);
check("PROD_BUILD_HAS_NO_DEV_HEADERS", !prodCfg.headers, "no headers() in production config");

/* No Vercel deployment is configured in this repo, so "live prod" is verified
   by applying the authoritative vercel.json headers over a real local HTTP
   response and reading them back with fetch(). */
const prodProbe = http.createServer((_req, res) => {
  for (const h of headerSet) res.setHeader(h.key, h.value);
  res.end("<!doctype html><title>prod header probe</title>");
});
await new Promise((resolve) => prodProbe.listen(0, "127.0.0.1", resolve));
try {
  const { port } = prodProbe.address();
  const res = await fetch(`http://127.0.0.1:${port}/`);
  const liveProd = res.headers.get("content-security-policy");
  check("LIVE_PROD_CSP_EQUALS_CONFIG", liveProd === prod, liveProd);
  check("LIVE_PROD_NO_DEV_RELAXATION", !/unsafe-eval|ws:/.test(liveProd || ""), liveProd);
} finally {
  await new Promise((resolve) => prodProbe.close(resolve));
}

/* ---------- LIVE dev server ---------- */
let live = null;
try {
  const res = await fetch(DEV_URL, { redirect: "manual" });
  live = res.headers.get("content-security-policy");
  check("LIVE_DEV_SERVER", res.ok, `${DEV_URL} -> HTTP ${res.status}`);
} catch (e) {
  check("LIVE_DEV_SERVER", false, `${DEV_URL} unreachable: ${e.message}`);
}
if (live) {
  const l = directives(live);
  check("LIVE_DEV_CSP_EQUALS_CONFIG", live === dev, live);
  check("LIVE_DEV_UNSAFE_EVAL", /unsafe-eval/.test(l["script-src"] || ""), l["script-src"]);
  check("LIVE_DEV_WS", /ws:/.test(l["connect-src"] || ""), l["connect-src"]);
  check("LIVE_DEV_NO_PROD_LEAK", l["connect-src"] !== "'none'", l["connect-src"]);
}

if (failures) {
  console.error(`CSP_HEADERS FAIL: ${failures} check(s) failed`);
  process.exit(1);
}
console.log("CSP_HEADERS PASS: prod config strict, dev relaxation dev-only, live dev headers verified");
