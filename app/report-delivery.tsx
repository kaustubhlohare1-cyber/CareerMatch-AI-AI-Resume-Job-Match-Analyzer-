"use client";

import { useState, type FormEvent } from "react";

export default function ReportDelivery({ token }: { token: string }) {
  const [email, setEmail] = useState("");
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
      const response = await fetch("/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportToken: token, email, consent }),
      });
      const data = await response.json();
      setSent(response.ok);
      setMessage(data.message ?? "Delivery could not be confirmed.");
    } catch {
      setMessage("Delivery could not be confirmed. Check your inbox before requesting another report.");
    } finally {
      setPending(false);
    }
  }

  return <form onSubmit={send} className="mt-8 border-t border-slate-700 pt-6">
    <h3 className="text-lg font-semibold">Email this report</h3>
    <p className="mt-2 text-sm text-slate-300">Available to approved recipients. The email includes the score, summary, improvements and interview questions.</p>
    <fieldset disabled={pending || sent} className="mt-4 space-y-4">
      <label className="block max-w-md">Email address
        <input type="email" required autoComplete="email" maxLength={254} value={email}
          onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-600 bg-slate-950 p-3" />
      </label>
      <label className="flex gap-3">
        <input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} />
        <span>I agree to email this report via Make and Gmail and log my email, target role and score in Google Sheets.</span>
      </label>
      <button type="submit" disabled={!consent || pending || sent} className="rounded-xl border border-slate-500 px-4 py-2 disabled:opacity-50">
        {pending ? "Sending…" : sent ? "Report sent" : "Send report"}
      </button>
    </fieldset>
    {message && <p role="status" className="mt-3 text-sm">{message}</p>}
  </form>;
}
