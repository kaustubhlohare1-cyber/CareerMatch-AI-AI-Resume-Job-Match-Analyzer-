import { createHmac, randomInt } from "node:crypto";

export const EMAIL_WINDOW_MS = 31 * 86400000;
export const CREDIT_BUDGET = 700;
export const DAILY_CREDIT_BUDGET = 100;
export const OTP_COST = 4;
export const REPORT_COST = 6;
export const OTP_TTL = 600;
export const MAX_OTP_ATTEMPTS = 5;
const namespace = "careermatch:{reports}:";

export function recipientDigest(email: string, secret: string) {
  return createHmac("sha256", secret).update(email).digest("hex");
}
export function createOtp() { return String(randomInt(0, 1000000)).padStart(6, "0"); }
export function otpDigest(id: string, recipient: string, code: string, secret: string) {
  return createHmac("sha256", secret).update(JSON.stringify(["otp-v1", id, recipient, code])).digest("hex");
}
export function emailKeys(id: string, recipient: string, now: number) {
  const day = Math.floor(now / 86400000);
  return {
    delivery: namespace + "delivery:" + id,
    recipient: namespace + "recipient:" + recipient + ":" + day,
    challenge: namespace + "challenge:" + id,
    challengeIssued: namespace + "challenge-issued:" + id,
    recipientOtp: namespace + "recipient-otp:" + recipient + ":" + day,
    budget: namespace + "credit-budget:v1",
    dayBudget: namespace + "credit-day:" + day,
  };
}

// Every attempted Make call is charged conservatively before it leaves the app.
// ZSET holds one member per estimated credit for a rolling 31-day window.
const budget = `
local now = tonumber(ARGV[1])
local cost = tonumber(ARGV[2])
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - tonumber(ARGV[3]))
if redis.call('ZCARD', KEYS[1]) + cost > tonumber(ARGV[4]) then return -2 end
if tonumber(redis.call('GET', KEYS[2]) or '0') + cost > tonumber(ARGV[5]) then return -2 end
local function spend()
  for i=1,cost do redis.call('ZADD', KEYS[1], now, ARGV[6] .. ':' .. i) end
  redis.call('EXPIRE', KEYS[1], 2764800)
  redis.call('INCRBY', KEYS[2], cost)
  redis.call('EXPIRE', KEYS[2], 172800)
end
`;
export const reserveOtpScript = budget + `
if redis.call('EXISTS', KEYS[3]) == 1 or redis.call('EXISTS', KEYS[4]) == 1 then return 0 end
if tonumber(redis.call('GET', KEYS[5]) or '0') >= 3 then return -1 end
redis.call('HSET', KEYS[6], 'digest', ARGV[7], 'attempts', '0', 'recipient', ARGV[8])
redis.call('EXPIRE', KEYS[6], tonumber(ARGV[9]))
redis.call('SET', KEYS[4], '1', 'EX', 86400)
redis.call('INCR', KEYS[5])
redis.call('EXPIRE', KEYS[5], 172800)
spend()
return 1`;

export const claimReportScript = budget + `
if redis.call('EXISTS', KEYS[3]) == 1 then return 0 end
if tonumber(redis.call('GET', KEYS[4]) or '0') >= 3 then return -1 end
if ARGV[7] == 'public' then
  if redis.call('EXISTS', KEYS[5]) == 0 then return -3 end
  if redis.call('HGET', KEYS[5], 'recipient') ~= ARGV[9] then return -3 end
  if redis.call('HGET', KEYS[5], 'digest') ~= ARGV[8] then
    local attempts = redis.call('HINCRBY', KEYS[5], 'attempts', 1)
    if attempts >= tonumber(ARGV[10]) then redis.call('DEL', KEYS[5]) end
    return -3
  end
  redis.call('DEL', KEYS[5])
end
redis.call('SET', KEYS[3], 'submitted', 'EX', 86400)
redis.call('INCR', KEYS[4])
redis.call('EXPIRE', KEYS[4], 172800)
spend()
return 1`;

function budgetArgs(now: number, cost: number, unique: string) {
  return [String(now), String(cost), String(EMAIL_WINDOW_MS), String(CREDIT_BUDGET), String(DAILY_CREDIT_BUDGET), unique];
}
export function otpReservation(id: string, recipient: string, digest: string, now: number) {
  const k = emailKeys(id, recipient, now);
  return ["EVAL", reserveOtpScript, "6", k.budget, k.dayBudget, k.delivery, k.challengeIssued, k.recipientOtp, k.challenge,
    ...budgetArgs(now, OTP_COST, id + ":otp"), digest, recipient, String(OTP_TTL)];
}
export function reportReservation(id: string, recipient: string, digest: string, publicEmail: boolean, now: number) {
  const k = emailKeys(id, recipient, now);
  return ["EVAL", claimReportScript, "5", k.budget, k.dayBudget, k.delivery, k.recipient, k.challenge,
    ...budgetArgs(now, REPORT_COST, id + ":report"), publicEmail ? "public" : "demo", digest, recipient, String(MAX_OTP_ATTEMPTS)];
}
