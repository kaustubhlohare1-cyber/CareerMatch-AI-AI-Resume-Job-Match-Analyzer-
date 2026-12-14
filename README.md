# CareerMatch AI

**Source version: 0.3.0** · [Live application](https://careermatch-ai-beryl.vercel.app/) · [Version history](CHANGELOG.md) · [Project status and improvement tracker](docs/PROJECT_STATUS.md)

Resume-to-job compatibility checker with a fictional demo. Use Load sample, then Analyze resume. Upload a text-based PDF or DOCX (up to 5 MB), or paste your resume. Extraction happens in the browser. Review the extracted text, remove personal details, add a job description, and analyze. Scanned PDFs require OCR outside the app. Download the report as a PDF or copy it. Review the score, evidence, suggested improvements and five interview questions.

Install with `npm install` on Node.js 22 or later. Run `npm run dev` and open http://localhost:3000.

Verify with `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. On Vercel use the Next.js framework preset and repository root. Check `/api/health` after deployment.

Optional report email and Sheets logging require a connected Make scenario. Verified public email mode requires a separate OTP scenario and explicit activation; otherwise only demo recipients are permitted. Follow [the setup guide](docs/report-automation.md).

## Enable live analysis

Create a Groq API key and an Upstash Redis database on their free plans. In Vercel Project Settings → Environment Variables, set the variables in `.env.example` for Production with your own Groq key and Redis REST URL and token. Use `openai/gpt-oss-20b` for the documented free-tier setup. If Vercel Marketplace supplied `KV_REST_API_URL` and `KV_REST_API_TOKEN`, the app uses that pair when a complete manual Upstash pair is unavailable. Set `MOCK_MODE=false` and redeploy. Keep keys out of source control.

Check `/api/health` for `mode: live`, which indicates configuration is present. Then edit the fictional sample and run it to verify a real report. The original, unedited sample always returns its labeled fixture. The Redis limiter caps live requests at 20 per UTC hour for the deployment and fails closed if Redis cannot be reached.

## How scoring works

Live compatibility scores come from repeatable text matching. The same resume and job description yield the same score even if Groq phrases the feedback differently. The score uses the five weighted categories in the assignment, excluding categories with no recognized criteria. Experience and qualifications measure explicit mentions and phrasing overlap. The report cannot verify years of experience, degree equivalence, or proficiency.
