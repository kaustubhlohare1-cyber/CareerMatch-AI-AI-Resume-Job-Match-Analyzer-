import fixture from "../../../fixtures/report.json";
import { sample } from "../../../lib/sample";
import { compatibilityScore } from "../../../lib/score.mjs";
import { analyze, AnalysisQuotaError, inputSchema, liveEnabled, reserveAnalysis } from "../../../lib/analysis";

async function readInput(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let total = 0;
  let body = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return JSON.parse(body + decoder.decode());
    total += value.byteLength;
    if (total > 150_000) {
      await reader.cancel();
      return null;
    }
    body += decoder.decode(value, { stream: true });
  }
}

export async function POST(request: Request) {
  const parsed = inputSchema.safeParse(await readInput(request).catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter all three fields within the character limits." }, { status: 400 });
  const { role, resume, job } = parsed.data;
  if (role === sample.role && resume === sample.resume && job === sample.job) {
    return Response.json({ ...fixture, match_score: compatibilityScore(fixture.scores) });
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
    return Response.json({ ...result, mock: false, target_role: role, match_score: compatibilityScore(result.scores) }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof AnalysisQuotaError) {
      return Response.json({ error: "The analysis provider has reached its usage limit. Try again later." }, { status: 429 });
    }
    return Response.json({ error: "A valid live report could not be generated. Try again." }, { status: 502 });
  }
}
