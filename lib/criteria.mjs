const groups = {
  skills: [
    ["sql", "postgresql", "mysql", "t-sql"], ["power bi", "powerbi"], ["excel", "spreadsheets"],
    ["python"], ["tableau"], ["r programming", "r language"], ["statistics", "statistical analysis"],
    ["data validation", "validate data", "data quality"], ["data cleaning", "data cleansing"],
    ["dashboard", "dashboards", "dashboarding"], ["data visualization", "data visualisation"],
    ["kpi", "kpis", "key performance indicators"], ["process mapping", "bpmn"],
    ["requirements gathering", "gather requirements", "gather stakeholder requirements", "requirements elicitation"],
    ["user stories", "acceptance criteria"], ["uat", "user acceptance testing"], ["jira"], ["agile", "scrum"],
    ["machine learning"], ["etl", "elt"], ["automation", "automated"], ["api", "apis"],
  ],
  experience: [
    ["reconciliation", "reconcile", "reconciled", "reconciliations"], ["variance", "variances"],
    ["discrepancy", "discrepancies", "exception analysis", "exceptions"],
    ["reporting", "reports", "report"], ["stakeholder", "stakeholders"],
    ["process improvement", "process improvements", "continuous improvement"],
    ["forecast", "forecasting"], ["audit", "audits"], ["root cause analysis"],
  ],
  domain: [
    ["insurance", "underwriting", "policy administration"], ["claims", "claims processing"],
    ["financial operations", "finance operations"], ["banking"], ["inventory", "stock"],
    ["retail"], ["healthcare"], ["supply chain"], ["marketing"], ["e-commerce", "ecommerce"],
  ],
  qualifications: [
    ["bachelor", "bachelors", "bachelor's", "undergraduate degree"],
    ["master", "masters", "master's", "postgraduate degree"], ["mba"],
    ["pl-300", "power bi data analyst associate"], ["cbap", "certified business analysis professional"],
  ],
};

const stopWords = new Set(("about above across after also among and are based been before being both can candidate could description does each from have having help include including into job looking must need needs other our over preferred required requirements responsibility role should skills some than that the their them these they this those through under use used using want were what where which will with work would years your experience knowledge ability strong").split(" "));

function normalize(text) {
  return " " + text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim() + " ";
}

function hasTerm(text, term) {
  return text.includes(normalize(term));
}

function coverage(required, matched) {
  return required.length ? Math.round(100 * required.filter(matched).length / required.length) : null;
}

/** @param {string} resumeText @param {string} jobText */
export function evidenceScores(resumeText, jobText) {
  const resume = normalize(resumeText);
  const job = normalize(jobText);
  const qualificationsJob = job.replace(/\bno (?:[\p{L}\p{N}]+ ){0,3}(?:degree|certification) (?:is )?(?:required|requirement)\b/gu, " ");
  function groupScore(group, source = job) {
    const required = group.filter(aliases => aliases.some(term => hasTerm(source, term)));
    return coverage(required, aliases => aliases.some(term => hasTerm(resume, term)));
  }
  const keywords = [...new Set(job.trim().split(" ").filter(word => word.length >= 3 && !stopWords.has(word) && !/^\d+$/.test(word)))];
  return {
    skills: groupScore(groups.skills),
    experience: groupScore(groups.experience),
    keywords: coverage(keywords, term => hasTerm(resume, term)),
    domain: groupScore(groups.domain),
    qualifications: groupScore(groups.qualifications, qualificationsJob),
  };
}
