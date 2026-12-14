import { readJson } from "../../../lib/request";
import fixture from "../../../fixtures/report.json";
import { sample } from "../../../lib/sample";
import { evidenceScores } from "../../../lib/criteria.mjs";
import { compatibilityScore } from "../../../lib/score.mjs";
import { analyze, AnalysisProviderError, AnalysisQuotaError, inputSchema, liveEnabled, reserveAnalysis } from "../../../lib/analysis";

import { deliveryConfig, issueDelivery } from "../../../lib/delivery";

export const maxDuration = 30;

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await readJson(request, 150_000).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter all three fields within the character limits." }, { status: 400 });
  const { role, resume, job } = parsed.data;
  if (role === sample.role && resume === sample.resume && job === sample.job) {
    return Response.json({ ...fixture, match_score: compatibilityScore(fixture.scores) });
  }
  const scores = evidenceScores(resume, job);
  if (Object.values(scores).every(score => score === null)) {
    return Response.json({ error: "Include specific skills or responsibilities in the job description." }, { status: 400 });
  }
  if (!liveEnabled()) {
    return Response.json({ error: "Live analysis is currently disabled. Choose Load sample to try the demo." }, { status: 503 });
  }

  try {
    if (!(await reserveAnalysis())) {
      return Response.json({ error: "Live analysis has reached its hourly limit. Try again later." }, { status: 429 });
    }
  } catch {
    return Response.json({ error: "Live analysis is temporarily unavailable. Try again later." }, { status: 503 });
  }

  try {
    const result = await analyze(parsed.data);
    const score = compatibilityScore(scores);
    const delivery = deliveryConfig();
    const reportToken = delivery ? issueDelivery({
      role,
      score,
      summary: result.summary,
      improvements: result.resume_improvements,
      questions: result.interview_questions,
    }, delivery.signingKey) : undefined;
    return Response.json({ ...result, scores, mock: false, target_role: role, match_score: score, reportToken, publicEmail: delivery?.publicEmail ?? false }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof AnalysisQuotaError) {
      return Response.json({ error: "The analysis provider has reached its usage limit. Try again later." }, { status: 429 });
    }
    const providerStatus = error instanceof AnalysisProviderError ? error.status : null;
    const code = providerStatus === 401 || providerStatus === 403 ? "provider_auth"
      : providerStatus === 400 || providerStatus === 404 ? "provider_configuration"
      : providerStatus ? "provider_unavailable"
      : error instanceof Error && error.name === "TimeoutError" ? "provider_timeout" : "report_validation";
    console.warn("CareerMatch live analysis failed", { code, providerStatus });
    const message = code === "provider_auth" ? "Groq rejected the project credential. Contact the project owner."
      : code === "provider_configuration" ? "Groq rejected the analysis configuration. Contact the project owner."
      : code === "report_validation" ? "Groq returned a report that could not be validated. Try again."
      : "The analysis provider is temporarily unavailable. Try again.";
    return Response.json({ error: message, code }, { status: 502 });
  }
}
