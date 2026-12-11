import assert from "node:assert/strict";
import test from "node:test";
import { analyze, AnalysisProviderError, AnalysisQuotaError, inputSchema, liveEnabled, reserveAnalysis } from "../lib/analysis.ts";

const fixture = {
  role: "Data analyst",
  resume: "Built SQL dashboards.",
  job: "Requires SQL and dashboarding.",
};

test("input rejects empty and oversized resumes", () => {
  assert.equal(inputSchema.safeParse({ ...fixture, resume: " " }).success, false);
  assert.equal(inputSchema.safeParse({ ...fixture, resume: "x".repeat(12001) }).success, false);
});

test("Marketplace credentials work as a pair and mock mode stays opt-in for live", async t => {
  const variables = {
    MOCK_MODE: "false",
    GROQ_API_KEY: "test-key",
    GROQ_MODEL: "openai/gpt-oss-20b",
    UPSTASH_REDIS_REST_URL: "https://unused.example",
    UPSTASH_REDIS_REST_TOKEN: "",
    KV_REST_API_URL: "https://marketplace.example",
    KV_REST_API_TOKEN: "test-marketplace-token",
  };
  for (const [key, value] of Object.entries(variables)) {
    const previous = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    });
  }
  assert.equal(liveEnabled(), true);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://marketplace.example/");
    assert.equal(options.headers.Authorization, "Bearer test-marketplace-token");
    assert.equal(JSON.parse(options.body)[0], "EVAL");
    return Response.json({ result: 1 });
  });
  assert.equal(await reserveAnalysis(), true);
  process.env.MOCK_MODE = "true";
  assert.equal(liveEnabled(), false);
});

test("live report refuses non-verbatim evidence and handles Groq quota errors", async t => {
  const scores = { skills: 50, experience: null, keywords: 50, domain: null, qualifications: null };
  const report = {
    scores,
    matched_skills: [{ skill: "SQL", evidence: fixture.resume }],
    missing_skills: [],
    resume_improvements: ["State the dashboard's purpose."],
    interview_questions: ["Why SQL?", "Which join?", "Which metrics?", "How did you test?", "Who used it?"],
    summary: "The resume offers relevant evidence.",
  };
  let content = JSON.stringify(report);
  let status = 200;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    const request = JSON.parse(options.body);
    assert.equal(request.messages[0].role, "system");
    assert.deepEqual(JSON.parse(request.messages[1].content), fixture);
    if (status !== 200) return new Response(null, { status });
    return Response.json({ choices: [{ message: { content } }] });
  });
  assert.deepEqual(await analyze(fixture), report);
  content = JSON.stringify({ ...report, matched_skills: [{ skill: "SQL", evidence: "Invented quote" }] });
  assert.deepEqual((await analyze(fixture)).matched_skills, []);
  content = "invalid JSON";
  await assert.rejects(analyze(fixture), SyntaxError);
  status = 429;
  await assert.rejects(analyze(fixture), AnalysisQuotaError);
  status = 401;
  await assert.rejects(analyze(fixture), error => error instanceof AnalysisProviderError && error.status === 401);
});
