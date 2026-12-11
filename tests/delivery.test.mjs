import assert from "node:assert/strict";
import test from "node:test";
import { issueDelivery, readDelivery, reportEmailHtml, safeSheetText } from "../lib/delivery.ts";

const secret = "test-only-secret-with-at-least-32-characters";
const report = { role: "Analyst", score: 72, summary: "Evidence supports reporting.", improvements: ["Quantify the outcome."], questions: ["A?", "B?", "C?", "D?", "E?"] };

test("accepts signed reports and rejects tampering, expiration and incorrect keys", () => {
  const now = 42000;
  const token = issueDelivery(report, secret, now);
  assert.equal(readDelivery(token, secret, now).score, 72);
  const [body, sig] = token.split(".");
  assert.equal(readDelivery((body[0] === "A" ? "B" : "A") + body.slice(1) + "." + sig, secret, now), null);
  assert.equal(readDelivery(token, secret + "wrong", now), null);
  assert.equal(readDelivery(token, secret, now + 900000), null);
});

test("escapes spreadsheet formulas and strips control characters", () => {
  assert.equal(safeSheetText("\t=1+1"), "'=1+1");
  assert.equal(safeSheetText("Data\nAnalyst"), "Data Analyst");
});

test("email markup escapes supplied report text", () => {
  assert.ok(reportEmailHtml("<img src=x> & text").includes("&lt;img src=x&gt; &amp; text"));
});
