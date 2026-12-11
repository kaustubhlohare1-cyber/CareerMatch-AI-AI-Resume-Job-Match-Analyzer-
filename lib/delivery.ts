import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const line = z.string().trim().min(1).max(500);
const payloadSchema = z.object({
  id: z.uuid(),
  expires: z.number().int(),
  role: z.string().trim().min(1).max(100),
  score: z.number().int().min(0).max(100),
  summary: line,
  improvements: z.array(line).min(1).max(8),
  questions: z.array(line).length(5),
});

type Payload = z.infer<typeof payloadSchema>;

export function deliveryConfig() {
  const signingKey = process.env.REPORT_SIGNING_SECRET?.trim();
  const webhookKey = process.env.MAKE_WEBHOOK_SECRET?.trim();
  const endpoint = URL.parse(process.env.MAKE_WEBHOOK_URL?.trim() ?? "");
  const allowlist = new Set((process.env.DEMO_EMAIL_ALLOWLIST ?? "").split(",").map(email => email.trim().toLowerCase()).filter(email => z.email().safeParse(email).success));
  if (!signingKey || signingKey.length < 32 || !webhookKey || !allowlist.size ||
    endpoint?.protocol !== "https:" || !/^hook\.[a-z0-9-]+\.make\.com$/.test(endpoint.hostname) ||
    endpoint.username || endpoint.password || endpoint.port || endpoint.search || endpoint.hash) return null;
  return { signingKey, webhookKey, url: endpoint.href, allowlist };
}

const mac = (body: string, secret: string) => createHmac("sha256", secret).update(body).digest();

export function issueDelivery(report: Omit<Payload, "id" | "expires">, secret: string, now = Date.now()) {
  const payload = payloadSchema.parse({ ...report, id: randomUUID(), expires: now + 15 * 60_000 });
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return body + "." + mac(body, secret).toString("base64url");
}

export function readDelivery(token: string, secret: string, now = Date.now()) {
  if (token.length > 20000 || !/^[\w-]+\.[\w-]{43}$/.test(token)) return null;
  const [body, signature] = token.split(".");
  const actual = Buffer.from(signature, "base64url");
  const expected = mac(body, secret);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const payload = payloadSchema.parse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
    return payload.expires > now ? payload : null;
  } catch {
    return null;
  }
}

export function safeSheetText(value: string) {
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return /^[=+\-@]/u.test(cleaned) ? "'" + cleaned : cleaned;
}

export function reportEmailHtml(value: string) {
  return "<pre style=\"white-space:pre-wrap;font-family:Arial,sans-serif\">" + value
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") + "</pre>";
}
