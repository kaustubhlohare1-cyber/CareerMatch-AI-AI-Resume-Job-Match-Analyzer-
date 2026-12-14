"use client";

import { useState, type FormEvent } from "react";

export default function ReportDelivery({ token, publicEmail }: { token: string; publicEmail: boolean }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState(false);
  const [consent, setConsent] = useState(false);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!consent || pending || sent) return;
    setPending(true);
    setMessage("");
    try {
      const requesting = publicEmail && !requested;
      const response = await fetch(requesting ? "/api/verify-email" : "/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportToken: token, email, consent, ...(!requesting && publicEmail ? { code } : {}) }),
      });
      const data = await response.json();
      if (requesting) setRequested(response.ok || response.status === 502 || response.status === 409);
      else setSent(response.ok);
      setMessage(data.message ?? "Delivery could not be confirmed.");
    } catch {
      setMessage("Delivery could not be confirmed. Check your inbox before requesting another report.");
    } finally {
      setPending(false);
    }
  }

  return <form onSubmit={send} className="mt-8 border-t border-slate-700 pt-6">
    <h3 className="text-lg font-semibold">Email this report</h3>
    <p className="mt-2 text-sm text-slate-300">{publicEmail ? "Verify your email with a six-digit code before sending. Free usage limits apply." : "Demo email is available only to approved recipients; other visitors can download the PDF."} The email includes the score, summary, improvements and interview questions.</p>
    <fieldset disabled={pending || sent} className="mt-4 space-y-4">
      <label className="block max-w-md">Email address
        <input type="email" required autoComplete="email" maxLength={254} readOnly={requested} value={email}
          onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-950 p-3" />
      </label>
      <label className="flex gap-3">
        <input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} />
        <span>I agree to receive the verification code (when required) and report via Make and Gmail, and log my email, target role and score in Google Sheets.</span>
      </label>
      {publicEmail && requested && <label className="block max-w-md">Six-digit verification code
        <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code}
          onChange={event => setCode(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-950 p-3" />
      </label>}
      <button type="submit" disabled={!consent || pending || sent || (publicEmail && requested && !/^\d{6}$/.test(code))} className="rounded-xl border border-slate-500 px-4 py-2 disabled:opacity-50">
        {pending ? "Sending…" : sent ? "Report sent" : publicEmail && !requested ? "Send verification code" : "Send report"}
      </button>
    </fieldset>
    {message && <p role="status" className="mt-3 text-sm">{message}</p>}
  </form>;
}
