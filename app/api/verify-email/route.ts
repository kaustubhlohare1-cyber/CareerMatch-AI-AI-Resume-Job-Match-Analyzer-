import { z } from "zod";
import { readJson } from "../../../lib/request";
import { redisCommand } from "../../../lib/analysis";
import { deliveryConfig, readDelivery } from "../../../lib/delivery";
import { createOtp, otpDigest, otpReservation, recipientDigest } from "../../../lib/email-guard";

export const maxDuration = 25;
const input = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()).refine(email => email.length <= 254),
  consent: z.literal(true),
  reportToken: z.string().max(20000),
}).strict();
function answer(message: string, status: number) {
  return Response.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
  const config = deliveryConfig();
  if (!config?.publicEmail || !config.otpUrl || !config.otpKey) return answer("Public email verification is not enabled.", 503);
  const parsed = input.safeParse(await readJson(request, 24000).catch(() => null));
  if (!parsed.success) return answer("Enter a valid email and confirm consent.", 400);
  const { email, reportToken } = parsed.data;
  const report = readDelivery(reportToken, config.signingKey);
  if (!report) return answer("This report has expired. Run a new analysis.", 400);
  const recipient = recipientDigest(email, config.signingKey);
  const code = createOtp();
  const digest = otpDigest(report.id, recipient, code, config.signingKey);
  try {
    const result = await redisCommand(otpReservation(report.id, recipient, digest, Date.now()));
    if (result === 0) return answer("A code has already been requested for this report. Check your inbox or run a new analysis.", 409);
    if (result === -1 || result === -2) return answer("Free email limit reached. Download your PDF instead or try later.", 429);
    if (result !== 1) return answer("Verification temporarily unavailable.", 503);
  } catch { return answer("Verification temporarily unavailable.", 503); }
  try {
    const response = await fetch(config.otpUrl, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json", "x-make-apikey": config.otpKey },
      body: JSON.stringify({ request_id: report.id, recipient: email, consent: true, code }),
    });
    if (response.ok) {
      const receipt = await response.json().catch(() => null);
      if (receipt?.status === "sent" && receipt.request_id === report.id) return answer("Verification code sent. Check your inbox and spam folder.", 200);
    }
  } catch { /* A call may have sent despite timeout. Never automatically retry. */ }
  return answer("Code delivery could not be confirmed. Check your inbox; if a code arrived you can still use it.", 502);
}
