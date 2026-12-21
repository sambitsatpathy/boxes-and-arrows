import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const unit17 = read("course-unit17.js");
const lesson = unit17.slice(
  unit17.indexOf('COURSE_LESSONS["upi-in-india"]'),
  unit17.indexOf('COURSE_LESSONS["avoiding-double-payment"]'),
);
const quizzes = read("course-quizzes.js");
const glossary = read("glossary.js");

test("R17: UPI example is internally consistent", () => {
  assert.ok(lesson.includes("bob@okaxis"), "Bob's handle names his payee PSP bank");
  assert.ok(!lesson.includes("bob@axis"), "old handle gone");
  assert.ok(!lesson.includes("+91 12345678"), "placeholder phone gone");
  assert.ok(lesson.includes("HDFC, Alice's remitter bank"), "Alice's account bank is HDFC throughout");
  assert.ok(lesson.includes("ICICI, to NPCI") || lesson.includes("payer PSP bank, ICICI"),
    "ICICI is Alice's payer PSP bank, not her account bank");
});

test("R17: NPCI routes, banks move money", () => {
  assert.ok(!lesson.includes("NPCI debits"), "NPCI does not debit customer accounts");
  assert.ok(!lesson.includes("instructs SBI"), "no NPCI-instructs-SBI simplification");
  assert.ok(lesson.includes("HDFC verifies her PIN and balance and debits"));
  assert.ok(lesson.includes("beneficiary bank, which credits Bob"));
  assert.ok(!quizzes.includes("NPCI instruct"), "quiz wording matches");
});

test("R17: dated stats, limits, reversal and settlement", () => {
  assert.ok(!lesson.includes("60% of digital retail"), "undated stat gone");
  assert.ok(lesson.includes("November 2026"), "scale stat is dated");
  assert.ok(lesson.includes("24.7 billion payments"));
  assert.ok(lesson.includes("₹1 lakh"), "standard cap stated");
  assert.ok(lesson.includes("auto-reversal by the next calendar day (T+1)"));
  assert.ok(lesson.includes("deferred and netted"), "settlement described as deferred net");
  assert.ok(!lesson.includes("nightly file"), "no nightly-file simplification");
});

test("R17: glossary covers the UPI roles", () => {
  for (const t of ["Virtual payment address", "PSP bank", "Remitter bank", "Beneficiary bank"]) {
    assert.ok(glossary.includes(`t: "${t}"`), t + " entry present");
  }
});
