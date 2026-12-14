# CareerMatch AI — changelog

This is the human-readable release and improvement history. Git commits remain the source of truth. Dates are in IST.

## 0.3.0 — 2026-12-14 (public mode pending configuration)

- Added optional public email verification, report-bound one-time codes, atomic Redis attempt/recipient quotas and rolling 31-day estimated Make budget (700 credits; 100/day).
- Verification uses a separate authenticated Make webhook; existing demo flow remains default until explicitly enabled. No paid services added.
- Verified: GitHub Actions Verify run #22 passed tests, lint, typecheck and build; PR #2 merged at bdb0fc2. Pending: production configuration of both Make scenarios, end-to-end verification and Vercel public-mode confirmation. Make dashboard requires fresh authentication.

## 0.2.0 — 2026-12-14

### Added
- PDF and DOCX resume selection (up to 5 MB), automatic browser-side text extraction, editable extracted text and manual paste fallback.
- Downloadable multi-page PDF analysis report with score breakdown, evidence, gaps, improvements and five interview questions.
- Automated checks for invalid/oversized files, unreadable text, PDF extraction and generation, fixed demo score and verbatim evidence, and extraction using a fictional DOCX document.

### Fixed
- Corrected fictional resume evidence excerpts while preserving the fixed demo score of 71/100.
- Corrected PDF loading-task cleanup and parser options after test/type-check failures.
- Kept deterministic score calculation from v0.1 and clarified that live AI wording can vary.

### Verification
- GitHub [PR #1](https://github.com/kaustubhlohare1-cyber/CareerMatch-AI-AI-Resume-Job-Match-Analyzer-/pull/1) merged to main; production source commit `2da8a6b`.
- Vercel reported Ready/Current and the public upload control was observed.
- Automated tests, lint, type checking and production build passed; the initial release ran 16 tests, followed by a successful additional DOCX test on `ff2d5e9`.
- Live browser DOCX selection was interrupted; automated DOCX extraction passed. Scanned PDFs need external OCR. Live download and repeated demo submissions were not independently rechecked after this deployment.

## 0.1.0 — 2026-12-11 to 2026-12-14

### Added
- Responsive Next.js resume/JD comparison with target role, fictional sample, score breakdown, evidence, missing skills, improvements, summary and five interview questions.
- Explicit mock/demo mode and opt-in live Groq analysis, validated structured JSON, provider/configuration/quota diagnostics.
- Upstash Redis rate limiter (20 live analyses per UTC hour), support for Marketplace credentials, and fail-closed behavior.
- Reproducible weighted scores from text evidence; stale reports cleared when inputs change.
- Consent-based email delivery via authenticated Make webhook, Gmail, Google Sheets logging and matching receipt confirmation.
- Signed short-lived report tokens, email allowlist, recipient quota and atomic duplicate request prevention; escaped report HTML and safe Sheet values.
- GitHub Actions verification, Vercel configuration, README, privacy notice and automation guide.

### Reliability improvements
- Provider output constraints, structured-request JSON fallback and recovery for truncated/invalid model reports.
- Node test-runner compatibility and deployment/lint fixes.
- Make scenario scheduling and receipt handling documented.

### Verification
- On 2026-12-14 the production health endpoint reported live analysis and email enabled.
- A fictional Data Analyst report scored 80/100; Make confirmed sending and logging, and Gmail independently showed the received report. The Sheet itself was not independently inspected in that session.
- The built-in fictional sample has a fixed 71/100 score; it is not the same as the separate live test.

## Maintenance rule

Record every future change in this changelog with date, version or Unreleased heading, actual verification status, and limitations. Never record credentials or personal resume content.
