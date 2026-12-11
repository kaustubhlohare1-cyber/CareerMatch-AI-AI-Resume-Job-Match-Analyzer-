import { readJson } from "../../../lib/request";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { redisCommand } from "../../../lib/analysis";
import { deliveryConfig, readDelivery, reportEmailHtml, safeSheetText } from "../../../lib/delivery";

export const maxDuration = 25;

const requestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()).refine(email => email.length <= 254),
  consent: z.literal(true),
  reportToken: z.string().max(20000),
}).strict();

const claim = `if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
local count = tonumber(redis.call('GET', KEYS[2]) or '0')
if count >= 3 then return -1 end
redis.call('SET', KEYS[1], 'submitted', 'EX', 86400)
if redis.call('INCR', KEYS[2]) == 1 then redis.call('EXPIRE', KEYS[2], 86400) end
return 1`;

function answer(message: string, status: number) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const config = deliveryConfig();
  if (!config) return answer("Email delivery is currently unavailable.", 503);
  const parsed = requestSchema.safeParse(await readJson(request, 24_000).catch(() => null));
  if (!parsed.success) return answer("Enter a valid email and confirm consent.", 400);
  const { email, reportToken } = parsed.data;
  const report = readDelivery(reportToken, config.signingKey);
  if (!report) return answer("This report has expired. Run a new analysis.", 400);
  if (!config.allowlist.has(email)) return answer("This release sends reports only to approved recipients.", 403);
  const recipient = createHmac("sha256", config.signingKey).update(email).digest("hex");
  const day = Math.floor(Date.now() / 86400000);
  try {
    const status = await redisCommand(["EVAL", claim, "2", "careermatch:{reports}:delivery:" + report.id, "careermatch:{reports}:recipient:" + recipient + ":" + day]);
    if (status === 0) return answer("This report has already been submitted.", 409);
    if (status === -1) return answer("This recipient has reached the daily report limit.", 429);
    if (status !== 1) return answer("Delivery is temporarily unavailable.", 503);
  } catch {
    return answer("Delivery is temporarily unavailable.", 503);
  }

  const emailText = [
    "CareerMatch AI report",
    report.role + " · " + report.score + "/100",
    report.summary,
    "Resume improvements",
    ...report.improvements,
    "Interview questions",
    ...report.questions,
  ].join("\n");

  try {
    const response = await fetch(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-make-apikey": config.webhookKey },
      signal: AbortSignal.timeout(12000),
      redirect: "error",
      body: JSON.stringify({
        request_id: report.id,
        submitted_at: new Date().toISOString(),
        consent: true,
        recipient: email,
        sheet_email: safeSheetText(email),
        sheet_role: safeSheetText(report.role),
        score: report.score,
        email_text: emailText,
        email_html: reportEmailHtml(emailText),
      }),
    });
    if (response.ok) {
      const receipt = await response.json().catch(() => null);
      if (receipt?.status === "sent" && receipt.request_id === report.id) {
        return answer("Make confirmed the report was sent and logged.", 200);
      }
    }
  } catch {
    // A timeout can happen after Gmail sends. Keep the claim to prevent a duplicate.
  }
  console.warn("CareerMatch report delivery unconfirmed", { requestId: report.id });
  return answer("Delivery could not be confirmed. Check your inbox before requesting another report.", 502);
}
