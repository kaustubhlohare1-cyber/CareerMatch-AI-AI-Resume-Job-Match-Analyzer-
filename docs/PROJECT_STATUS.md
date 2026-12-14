# CareerMatch AI — project status and improvement tracker

Last reviewed: 2026-12-14 (IST)  
Current deployed version last verified: 0.2.0; 0.3.0 source merged; CI passed, activation pending configuration  
Owner: Kaustubh Lohare  
Purpose: a candidate-facing, non-commercial portfolio project. Help people compare their CV with a target JD and prepare for applications; not an employer hiring or screening decision system.

- Live application: https://careermatch-ai-beryl.vercel.app/
- Repository: https://github.com/kaustubhlohare1-cyber/CareerMatch-AI-AI-Resume-Job-Match-Analyzer-
- [Changelog](../CHANGELOG.md)
- [Automation setup](report-automation.md)
- [Assignment scope](../REQUIREMENTS.md)

## Current capabilities

| Capability | Status / evidence |
|---|---|
| Paste resume and JD; specify role | Implemented |
| PDF/DOCX upload and automatic local extraction | Implemented; automated extraction checks passed, upload control observed live |
| Editable extracted text and manual paste fallback | Implemented |
| Deterministic compatibility score for identical resume/JD | Implemented; automated scoring checks passed |
| Fictional sample | Fixed fixture, 71/100; no Groq request for exact unchanged sample |
| Live AI feedback and five interview questions | Implemented; production live test passed before v0.2; wording may vary |
| Copy and downloadable PDF report | Implemented; automated PDF generation passed |
| Gmail and Sheets automation | Approved demo recipient only; prior live Make receipt and Gmail delivery verified |
| Rate limits, consent, duplicate protection | Implemented; automated verification passed |
| GitHub Actions | Tests, lint, typecheck and build passed for v0.2 and DOCX test follow-up |
| Vercel production | v0.2 deployment verified Ready/Current on 2026-12-14; upload control visible |

## Operating constraints

- Free tiers only; no paid upgrades, automatic purchases, subscriptions or commercial hosting without separate owner approval. Target infrastructure subscription cost is INR 0, subject to provider/account settings and free-tier limits. Limits can change; quota exhaustion may interrupt features. Do not promise unconditional zero cost.
- Public visitors can analyze resumes and download their own report. Owner approved verified public email delivery on 2026-12-14. Public mode remains disabled until both Make scenarios and quotas are verified; demo allowlist remains the fallback.
- Original files are read in the browser; custom analysis text is sent to Groq. Remove personal details before analysis. Do not store raw resumes/JDs or expose credentials. Keep the Sheet private.
- The compatibility score estimates textual evidence; it is not proof of proficiency, ATS ranking, or likelihood of employment.
- Live analysis: 20 requests per UTC hour across the deployment. Report email: three per approved recipient per UTC day, one send attempt per signed report, 15-minute token expiry. Fictional sample does not require live AI.
- PDFs must contain readable text. Image-only/scanned PDFs require OCR outside the application. Maximum file size 5 MB, extracted resume text at most 12,000 characters, PDF at most 30 pages.

## Public email upgrade (0.3.0)

- Approved: verified public delivery, consent, free-tier budget, anti-abuse and PDF fallback.
- Verified: GitHub PR #2 merged; Verify run #22 completed successfully.\n- Pending: configure separate OTP webhook, remove approved-address filter from report scenario only after server-side verification is enabled, run end-to-end tests. Do not enable paid upgrades.

## Improvement backlog — not yet approved or implemented

| Priority | Improvement / remaining validation | State |
|---|---|---|
| High | Complete real-browser PDF/DOCX import and PDF download smoke tests; repeat identical sample and custom inputs | Pending follow-up |
| High | Independently inspect a consented Google Sheets row against its Make receipt | Pending follow-up |
| Medium | Add browser-level regression tests for upload, mobile layout, quota errors and downloads | Proposed |
| Medium | Improve handling of complex CV layouts and optional local OCR for scanned PDFs while preserving free-tier/privacy constraints | Proposed |
| Medium | Review service quotas periodically before wider portfolio sharing | Proposed |
| Low | Improve accessibility and report formatting after user feedback | Proposed |

Do not expand email eligibility, add authentication, collect candidate data, or add paid services without owner approval. No feature above is represented as completed merely because it appears in the backlog.

## Release checklist (every update)

1. Inspect current main branch and requirements; make scoped changes.
2. Record planned work and known limitations in this tracker; update changelog as implementation progresses.
3. Run tests, lint, typecheck and production build; record actual results and fix failures before release.
4. Commit to GitHub and verify the new commit/branch. Verify Vercel deployment and the public interface for application changes; test integrations only with approved fictional data/recipients.
5. Mark work implemented, verified, or pending accurately; link commits/PRs and document limitations. Keep secrets and personal CVs out of the repo.
