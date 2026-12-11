import { z } from "zod";
import fixture from "../../../fixtures/report.json";
import { sample } from "../../../lib/sample";
import { compatibilityScore } from "../../../lib/score.mjs";

const schema = z.object({
  role: z.string().trim().min(1).max(100),
  resume: z.string().trim().min(1).max(12000),
  job: z.string().trim().min(1).max(12000),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter all three fields within the character limits." }, { status: 400 });
  const { role, resume, job } = parsed.data;
  if (role !== sample.role || resume !== sample.resume || job !== sample.job) {
    return Response.json({ error: "This demo uses fictional sample text. Choose Load sample to try it." }, { status: 422 });
  }
  return Response.json({ ...fixture, match_score: compatibilityScore(fixture.scores) });
}
