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

test("browser DOCX reader extracts fictional resume text", async () => {
  const { default: mammoth } = await import("mammoth/mammoth.browser.js");
  const bytes = Uint8Array.from(Buffer.from("UEsDBBQAAAAIAEeQjl2PmOsf5gAAAJ4BAAATAAAAW0NvbnRlbnRfVHlwZXNdLnhtbH2Qu07EMBBFeyT+wXKLYgcKhFCSLXiUQLF8gOVMEgt7xvLMhvD3KLvLFmihvo9zdZvNkqKaoXAgbPW1qbUC9NQHHFv9vn2u7vSma7ZfGVgtKSK3ehLJ99aynyA5NpQBlxQHKskJGyqjzc5/uBHsTV3fWk8ogFLJ2qG75hEGt4uinhYBPGALRNbq4WBcWa12OcfgnQRCO2P/i1IdCaZA3Ht4CpmvlhS1PUtYlb8Bx9zrDKWEHtSbK/LiErTaflLpbU9+lwDF/F9zZicNQ/Bwyq9tuZAH5oBjiuakJBfwZ7/d391dXnwDUEsDBBQAAAAIAEeQjl2JJHCqxQAAAAMBAAARAAAAd29yZC9kb2N1bWVudC54bWxFz8FKxDAQxvG74DsMudt0PYiUtgvCLggeFPUBssnYBpKZMpPddt9esh68/Ob2/5h+v+UEFxSNTIPZNa0BJM8h0jSY76/jw7PZj/3aBfbnjFRgy4m0Wwczl7J01qqfMTtteEHacvphya5owzLZlSUswh5VI0052ce2fbLZRTI1eeJwrXepSKWMx+hLZHIJBPWcsYPPjzc4bB4TvPOKAi+vEJzOJ3YSFCJdkArLFQQ9k48puhpoeltzVbm53PybtP/vjPd3v1BLAwQUAAAACABHkI5dUAyxaKgAAAAaAQAACwAAAF9yZWxzLy5yZWxzjc+xCsIwFAXQXfAfwtttWgcRadpFhK5SPyAkr20wyQtJ1Pr3Lg5WHFwvl3O5dTs7y+4YkyEvoCpKYOgVaeNHAZf+tNlD29RntDIb8mkyIbHZWZ8ETDmHA+dJTehkKiign50dKDqZU0Fx5EGqqxyRb8tyx+OnAUuTdVpA7HQFrH8G/MemYTAKj6RuDn3+MfHVANbLOGIW8KCouX7Hxews8Kbmi4vNevUCUEsBAhQAFAAAAAgAR5COXY+Y6x/mAAAAngEAABMAAAAAAAAAAAAAAAAAAAAAAFtDb250ZW50X1R5cGVzXS54bWxQSwECFAAUAAAACABHkI5diSRwqsUAAAADAQAAEQAAAAAAAAAAAAAAAAAXAQAAd29yZC9kb2N1bWVudC54bWxQSwECFAAUAAAACABHkI5dUAyxaKgAAAAaAQAACwAAAAAAAAAAAAAAAAALAgAAX3JlbHMvLnJlbHNQSwUGAAAAAAMAAwC5AAAA3AIAAAAA", "base64"));
  const result = await mammoth.extractRawText({ arrayBuffer: bytes.buffer });
  assert.match(cleanResumeText(result.value), /SQL Excel Power BI dashboards inventory reconciliation/);
});
