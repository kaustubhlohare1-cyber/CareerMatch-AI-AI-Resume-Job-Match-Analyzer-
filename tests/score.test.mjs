import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { compatibilityScore } from "../lib/score.mjs";

const report = JSON.parse(readFileSync(new URL("../fixtures/report.json", import.meta.url), "utf8"));
test("sample report rounds to 71 and includes five questions", () => {
  assert.equal(compatibilityScore(report.scores), 71);
  assert.equal(report.interview_questions.length, 5);
});
test("invalid and all-null reports are rejected", () => {
  assert.throws(() => compatibilityScore({}), RangeError);
  assert.throws(() => compatibilityScore({ ...report.scores, skills: 101 }), RangeError);
  assert.throws(() => compatibilityScore(Object.fromEntries(Object.keys(report.scores).map(key => [key, null]))), RangeError);
});
