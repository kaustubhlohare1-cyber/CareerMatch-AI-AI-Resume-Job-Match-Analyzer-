import assert from "node:assert/strict";
import test from "node:test";
import { evidenceScores } from "../lib/criteria.mjs";
import { compatibilityScore } from "../lib/score.mjs";

test("forces stable scores and counts an unevidenced required skill", () => {
  const resume = "Built SQL queries. Created Power BI dashboards and used Excel to reconcile inventory.";
  const job = "Use SQL, Power BI, Excel and Python to reconcile inventory.";
  const scores = evidenceScores(resume, job);
  assert.equal(scores.skills, 75);
  assert.equal(scores.domain, 100);
  assert.equal(scores.qualifications, null);
  assert.deepEqual(evidenceScores(resume.toUpperCase(), job.toUpperCase()), scores);
  assert.ok(compatibilityScore(scores) < 100);
});

test("honors aliases, word boundaries, and clearly waived qualifications", () => {
  const scores = evidenceScores("MySQL and excellence. Reconciled records.", "SQL and Excel reconciliation. No bachelor degree required.");
  assert.equal(scores.skills, 50);
  assert.equal(scores.experience, 100);
  assert.equal(scores.qualifications, null);
});
