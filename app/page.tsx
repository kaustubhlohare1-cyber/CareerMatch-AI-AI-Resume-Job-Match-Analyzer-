"use client";

import Link from "next/link";
import ReportDelivery from "./report-delivery";
import { extractResume } from "../lib/resume-file";
import { downloadReport } from "../lib/report-pdf";
import { useState, type FormEvent } from "react";
import { sample } from "../lib/sample";
import type fixture from "../fixtures/report.json";
import type { weights } from "../lib/score.mjs";

type Report = Omit<typeof fixture, "scores"> & { scores: Record<keyof typeof weights, number | null>; reportToken?: string; publicEmail?: boolean };

const empty = { role: "", resume: "", job: "" };
const field = "mt-2 w-full rounded-xl border border-slate-600 bg-slate-950 p-3";
const panel = "rounded-2xl border border-slate-700 bg-slate-900 p-6";

export default function Home() {
  const [form, setForm] = useState(empty);
  const [report, setReport] = useState<Report>();
  const [pending, setPending] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function reset(next: typeof empty) {
    setForm(next);
    setReport(undefined);
    setError("");
    setMessage("");
  }

  async function importResume(file: File) {
    setExtracting(true);
    setError("");
    setMessage("");
    try {
      const resume = await extractResume(file);
      reset({ ...form, resume });
      setMessage("Resume extracted. Review the text and remove personal details before analyzing.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the file. Paste the resume text instead.");
    } finally {
      setExtracting(false);
    }
  }

  async function exportReport() {
    if (!report) return;
    setExporting(true);
    setError("");
    try {
      await downloadReport(report);
      setMessage("PDF report downloaded.");
    } catch {
      setError("Could not create a PDF. You can still copy the report.");
    } finally {
      setExporting(false);
    }
  }

  async function analyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (extracting || pending) return;
    setPending(true);
    setError("");
    setMessage("");
    setReport(undefined);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Analysis failed. Try again.");
        return;
      }
      setReport(data);
      setMessage(data.mock ? "Sample report ready." : "Live report ready.");
    } catch {
      setError("Could not load the report. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function copyReport() {
    if (!report) return;
    const text = [
      report.mock ? "CareerMatch AI | Fictional sample" : "CareerMatch AI | Live analysis",
      report.target_role + " · " + report.match_score + "/100",
      report.summary,
      "Breakdown: " + Object.entries(report.scores).map(([label, score]) => label + ": " + (score ?? "N/A")).join(", "),
      "Evidence", ...report.matched_skills.map(({ skill, evidence }) => skill + ": " + evidence),
      "Skills to evidence", ...report.missing_skills.map(({ skill, priority }) => skill + " (" + priority + ")"),
      "Resume improvements", ...report.resume_improvements,
      "Interview questions", ...report.interview_questions.map((question, index) => (index + 1) + ". " + question),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Report copied.");
    } catch {
      setMessage("Clipboard unavailable. Select the report text to copy it.");
    }
  }

  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <header className="mb-10 flex justify-between gap-4 border-b border-slate-700 pb-5">
      <span className="font-semibold">CareerMatch <span className="text-indigo-300">AI</span></span>
      <Link className="text-slate-300 underline" href="/privacy">Privacy</Link>
    </header>
    <div className="mb-8">
      <p className="mb-3 text-sm font-semibold text-emerald-300">Resume comparison</p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Resume & job match</h1>
      <p className="mt-4 max-w-xl text-slate-300">Review the skills you can evidence, identify gaps, and get five interview practice questions. Load the fictional sample to try the demo. Custom analysis, when enabled, sends the form text to Groq. Remove personal details before submitting.</p>
    </div>
    <form onSubmit={analyze} className={panel}>
      <fieldset disabled={pending || extracting} className="space-y-5">
        <label className="block max-w-lg font-medium">Target role
          <input className={field} value={form.role} required maxLength={100} onChange={event => reset({ ...form, role: event.target.value })} />
        </label>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
          <label className="block font-medium">Upload resume (PDF or DOCX)
            <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className={field + " text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-400 file:px-3 file:py-2 file:font-semibold file:text-slate-950"} onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void importResume(file); }} />
          </label>
          <p className="text-sm text-slate-400">{extracting ? "Extracting resume text…" : "Up to 5 MB. Text-based PDFs and DOCX files. Files are read in your browser; edit the extracted text below."}</p>
          <label className="block font-medium">Resume text
            <textarea className={field} rows={6} value={form.resume} required maxLength={12000} onChange={event => reset({ ...form, resume: event.target.value })} />
          </label>
          </div>
          <label className="block font-medium">Job description
            <textarea className={field} rows={6} value={form.job} required maxLength={12000} onChange={event => reset({ ...form, job: event.target.value })} />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="rounded-xl bg-indigo-500 px-5 py-3 font-semibold text-slate-950" type="submit">{pending ? "Analyzing…" : "Analyze resume"}</button>
          <button className="rounded-xl border border-slate-500 px-4 py-3" type="button" onClick={() => reset(sample)}>Load sample</button>
          <button className="px-4 py-3 text-slate-300 underline" type="button" onClick={() => reset(empty)}>Clear</button>
        </div>
      </fieldset>
    </form>
    {error && <p role="alert" className="mt-4 text-red-300">{error}</p>}
    <p role="status" className="mt-4 text-emerald-300">{message}</p>
    {report && <section className={panel + " mt-6"} aria-labelledby="report-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h2 id="report-title" className="text-2xl font-bold">{report.target_role} compatibility</h2>
        <p className="mt-2 text-4xl font-bold text-emerald-300">{report.match_score}<span className="text-lg text-slate-300"> / 100</span></p></div>
        <div className="flex flex-wrap gap-2"><button className="rounded-lg border border-slate-500 px-4 py-2" onClick={copyReport}>Copy report</button>
        <button className="rounded-lg bg-indigo-400 px-4 py-2 font-semibold text-slate-950 disabled:opacity-60" disabled={exporting} onClick={exportReport}>{exporting ? "Creating PDF…" : "Download PDF"}</button></div>
      </div>
      <p className="mt-3 text-slate-300">{report.summary}</p>
      <p className="mt-2 text-sm text-slate-400">{report.mock ? "Fictional sample" : "Live Groq analysis"} · Text evidence estimate for interview preparation. Scores are repeatable for identical inputs; live AI feedback may vary.</p>
      <dl className="my-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {Object.entries(report.scores).map(([name, score]) => <div key={name} className="rounded-xl bg-slate-950 p-3">
          <dt className="capitalize text-slate-300">{name}</dt><dd className="font-bold">{score ?? "N/A"}</dd>
        </div>)}
      </dl>
      <div className="grid gap-6 md:grid-cols-2">
        <section><h3 className="text-lg font-semibold">Matched skills</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5">{report.matched_skills.map(item => <li key={item.skill}><strong>{item.skill}</strong><p className="text-slate-300">{item.evidence}</p></li>)}</ul>
        </section>
        <section><h3 className="text-lg font-semibold">Skills without evidence</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5">{report.missing_skills.map(item => <li key={item.skill}>{item.skill} <span className="text-slate-300">({item.priority} priority)</span></li>)}</ul>
        </section>
        <section><h3 className="text-lg font-semibold">Resume improvements</h3>
          <ul className="mt-2 list-disc space-y-2 pl-5">{report.resume_improvements.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
        <section><h3 className="text-lg font-semibold">Interview questions</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5">{report.interview_questions.map(item => <li key={item}>{item}</li>)}</ol>
        </section>
      </div>
      {report.reportToken && <ReportDelivery key={report.reportToken} token={report.reportToken} publicEmail={report.publicEmail ?? false} />}
    </section>}
  </main>;
}
