import assert from "node:assert/strict";
import test from "node:test";
import { validateResumeFile, cleanResumeText, extractResume } from "../lib/resume-file.ts";
import { createReportPdf, reportSections } from "../lib/report-pdf.ts";
import { sample } from "../lib/sample.ts";
import fixture from "../fixtures/report.json" with { type: "json" };
import { compatibilityScore } from "../lib/score.mjs";

test("resume files enforce format, size and readable text", () => {
  assert.equal(validateResumeFile("CV.PDF", 100), "pdf");
  assert.equal(validateResumeFile("CV.docx", 100), "docx");
  assert.throws(() => validateResumeFile("CV.exe", 100));
  assert.throws(() => validateResumeFile("CV.pdf", 0));
  assert.throws(() => validateResumeFile("CV.pdf", 6 * 1024 * 1024));
  assert.throws(() => cleanResumeText(" "));
  assert.throws(() => cleanResumeText("a".repeat(12001)));
  assert.equal(cleanResumeText(" SQL\r\nExcel "), "SQL\nExcel");
});

test("demo score is fixed and evidence is verbatim", () => {
  assert.equal(compatibilityScore(fixture.scores), fixture.match_score);
  for (const item of fixture.matched_skills) assert.ok(sample.resume.includes(item.evidence));
  assert.equal(fixture.interview_questions.length, 5);
});

test("PDF includes all report sections and produces a real PDF", async () => {
  assert.equal(reportSections(fixture).length, 6);
  const doc = await createReportPdf(fixture);
  assert.ok(doc.getNumberOfPages() >= 1);
  assert.equal(new TextDecoder().decode(doc.output("arraybuffer").slice(0, 5)), "%PDF-");
});

test("extracts text from a generated PDF resume", async () => {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  pdf.text("SQL Excel Power BI", 10, 10);
  const file = new File([pdf.output("arraybuffer")], "resume.pdf", { type: "application/pdf" });
  assert.match(await extractResume(file), /SQL Excel Power BI/);
});
