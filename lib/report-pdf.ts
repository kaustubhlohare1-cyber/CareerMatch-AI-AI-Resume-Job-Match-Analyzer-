type Report = {
  target_role: string; match_score: number; mock: boolean; summary: string;
  scores: Record<string, number | null>;
  matched_skills: { skill: string; evidence: string }[];
  missing_skills: { skill: string; priority: string }[];
  resume_improvements: string[]; interview_questions: string[];
};

export function reportSections(report: Report): [string, string[]][] {
  return [
    ["Summary", [report.summary]],
    ["Score breakdown", Object.entries(report.scores).map(([name, score]) => name + ": " + (score ?? "N/A"))],
    ["Matched skills", report.matched_skills.map(item => item.skill + ": " + item.evidence)],
    ["Skills without evidence", report.missing_skills.map(item => item.skill + " (" + item.priority + " priority)")],
    ["Resume improvements", report.resume_improvements],
    ["Interview questions", report.interview_questions.map((item, i) => (i + 1) + ". " + item)],
  ];
}

export async function createReportPdf(report: Report) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 22;
  const margin = 18;
  const width = 174;
  function text(value: string, size = 11, bold = false) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(bold ? "#23395b" : "#222222");
    const lines: string[] = doc.splitTextToSize(value.replace(/[\u0000-\u001f]/g, " ").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-"), width);
    const height = size * 0.48;
    for (const line of lines) {
      if (y + height > 276) { doc.addPage(); y = 22; }
      doc.text(line, margin, y);
      y += height;
    }
    y += 2;
  }
  text("CareerMatch AI", 22, true);
  text(report.target_role + " | " + report.match_score + "/100", 17, true);
  text(report.mock ? "Fictional sample report" : "Live analysis report", 10);
  text("Text evidence estimate for interview preparation, not a hiring prediction.", 10);
  for (const [heading, items] of reportSections(report)) {
    if (y > 252) { doc.addPage(); y = 22; }
    y += 4;
    text(heading, 13, true);
    for (const item of items.length ? items : ["None identified"]) text(item);
  }
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor("#666666");
    doc.text("CareerMatch AI | " + page + " / " + doc.getNumberOfPages(), margin, 287);
  }
  return doc;
}

export async function downloadReport(report: Report) {
  const doc = await createReportPdf(report);
  doc.save("CareerMatch-AI-Report.pdf");
}
