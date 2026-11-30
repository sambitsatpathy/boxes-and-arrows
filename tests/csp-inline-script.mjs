#!/usr/bin/env node
/* ADR-0001 scoped inline-script invariant. Production ships
   `script-src 'self' 'unsafe-inline'`, so the invariant that matters is about
   AUTHORED inline scripts in the sources the app actually serves.

   Scope is source, never build output: Next's `self.__next_f.push(...)` hydration
   payloads in out/ are inline by design and must not fail this check. Only the
   served app sources named by the ADR are scanned; mascot-concepts.html is an
   explicit exemption (standalone ideation page, inline <script> at line 333,
   never loaded by the app). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* Exempt by name, not by accident: the exemption is reported on every run. */
const EXEMPT = new Map([
  ["mascot-concepts.html",
    "standalone ideation page, inline <script> at line 333, never served by the app"],
]);

/* Served app sources only (ADR-0001 consequences). `components/` is picked up
   when it exists; out/, .next/, node_modules/, tests/ and docs/ are never scanned. */
const SOURCE_ROOTS = ["index.html", "next.config.mjs", "app", "components"];
const EXTENSIONS = new Set([".html", ".mjs", ".js", ".jsx", ".ts", ".tsx"]);

function collect(rel) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [rel];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
    const child = path.posix.join(rel, entry.name);
    if (entry.isDirectory()) return collect(child);
    return EXTENSIONS.has(path.extname(entry.name)) ? [child] : [];
  });
}

/* An authored inline script is a <script> opening tag with no src attribute.
   External scripts (`<script src=...>`) are the only kind this app ships. */
function inlineScripts(text) {
  const hits = [];
  for (const m of text.matchAll(/<script\b([^>]*)>/gi)) {
    if (/\bsrc\s*=/i.test(m[1] || "")) continue;
    hits.push({
      line: text.slice(0, m.index).split("\n").length,
      tag: m[0].slice(0, 80),
    });
  }
  return hits;
}

const sources = SOURCE_ROOTS.flatMap(collect)
  .filter((rel) => !EXEMPT.has(rel))
  .sort();
if (!sources.length) {
  console.error("FAIL no served sources found — check SOURCE_ROOTS");
  process.exit(1);
}

let failures = 0;
for (const rel of sources) {
  for (const hit of inlineScripts(fs.readFileSync(path.join(ROOT, rel), "utf8"))) {
    console.error(`FAIL ${rel}:${hit.line} authored inline <script>: ${hit.tag}`);
    failures++;
  }
}

for (const [rel, reason] of EXEMPT) {
  const abs = path.join(ROOT, rel);
  if (!fs.existsSync(abs)) {
    console.error(`FAIL exempt target missing: ${rel}`);
    failures++;
    continue;
  }
  const hits = inlineScripts(fs.readFileSync(abs, "utf8"));
  console.log(`EXEMPT ${rel} :: ${reason} (${hits.length} inline script found${hits.length ? " at line " + hits[0].line : ""})`);
}

if (failures) {
  console.error(`INLINE_SCRIPT_CHECK FAIL: ${failures} authored inline script(s) in served sources`);
  process.exit(1);
}
console.log(`INLINE_SCRIPT_CHECK PASS: ${sources.length} served sources scanned, ${EXEMPT.size} explicit exemption, 0 authored inline scripts`);
