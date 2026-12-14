import assert from "node:assert/strict";
import test from "node:test";
import { createOtp, recipientDigest, otpDigest, otpReservation, reportReservation, CREDIT_BUDGET, OTP_COST, REPORT_COST } from "../lib/email-guard.ts";
const key = "test-only-signing-key";
test("OTP is six digits and bound to both report and recipient", () => {
  const code = createOtp();
  assert.match(code, /^\d{6}$/);
  const a = recipientDigest("a@example.com", key);
  const b = recipientDigest("b@example.com", key);
  assert.notEqual(otpDigest("r1", a, code, key), otpDigest("r1", b, code, key));
  assert.notEqual(otpDigest("r1", a, code, key), otpDigest("r2", a, code, key));
  assert.notEqual(otpDigest("r1", a, code, key), otpDigest("r1", a, code, key + "x"));
});
test("reservations use shared budget, no raw addresses or plaintext OTP", () => {
  const r = recipientDigest("a@example.com", key);
  const digest = otpDigest("id", r, "123456", key);
  const otp = otpReservation("id", r, digest, 1000);
  const report = reportReservation("id", r, digest, true, 1000);
  assert.equal(otp[3], report[3]);
  assert.equal(otp[4], report[4]);
  assert.ok(otp.includes(String(CREDIT_BUDGET)));
  assert.ok(report.includes(String(CREDIT_BUDGET)));
  assert.ok(otp.includes(String(OTP_COST)));
  assert.ok(report.includes(String(REPORT_COST)));
  assert.ok(report.includes("public"));
  assert.ok(!otp.includes("123456"));
  assert.ok(!otp.includes("a@example.com"));
});

test("public-mode gate requires both distinct authenticated webhooks", async () => {
  const { deliveryConfig } = await import("../lib/delivery.ts");
  const previous = {...process.env};
  try {
    Object.assign(process.env, { REPORT_SIGNING_SECRET: "test-only-secret-longer-than-32-characters", MAKE_WEBHOOK_URL: "https://hook.us2.make.com/report", MAKE_WEBHOOK_SECRET: "test-key", DEMO_EMAIL_ALLOWLIST: "tester@example.com", PUBLIC_EMAIL_MODE: "false" });
    delete process.env.MAKE_OTP_WEBHOOK_URL; delete process.env.MAKE_OTP_WEBHOOK_SECRET;
    assert.equal(deliveryConfig().publicEmail, false);
    process.env.PUBLIC_EMAIL_MODE = "true";
    assert.equal(deliveryConfig(), null);
    process.env.MAKE_OTP_WEBHOOK_URL = process.env.MAKE_WEBHOOK_URL;
    process.env.MAKE_OTP_WEBHOOK_SECRET = "test-otp-key";
    assert.equal(deliveryConfig(), null);
    process.env.MAKE_OTP_WEBHOOK_URL = "https://hook.us2.make.com/otp";
    assert.equal(deliveryConfig().publicEmail, true);
  } finally {
    for (const name of ["REPORT_SIGNING_SECRET","MAKE_WEBHOOK_URL","MAKE_WEBHOOK_SECRET","DEMO_EMAIL_ALLOWLIST","PUBLIC_EMAIL_MODE","MAKE_OTP_WEBHOOK_URL","MAKE_OTP_WEBHOOK_SECRET"]) {
      if (previous[name] === undefined) delete process.env[name]; else process.env[name] = previous[name];
    }
  }
});
