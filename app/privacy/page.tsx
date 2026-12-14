import Link from "next/link";

export default function Privacy() {
  return <main className="mx-auto max-w-2xl px-6 py-16">
    <Link href="/" className="text-indigo-300 underline">CareerMatch AI</Link>
    <h1 className="mt-6 text-4xl font-bold">Privacy</h1>
    <p className="mt-5 text-slate-300">PDF and DOCX files are read locally in your browser; the original files are not uploaded. Review extracted text and remove personal details before analysis. Downloaded PDF reports are generated on your device. The app sends form text to its Vercel-hosted endpoint. Fictional sample submissions return a predefined report. When live mode is enabled, your custom resume, job description and role are sent to Groq to generate a report. Remove names, contact information and other personal details before submitting. The app does not persist these documents. Redis stores hourly usage counts without document content. If report email is enabled, demo mode restricts recipients; public mode verifies email ownership with a one-time code. Redis stores a keyed digest of the email and code, temporary attempt counters and usage limits; the code expires in ten minutes. The address and code are sent to Make and Gmail for verification, without the report or raw documents. Verification codes are not written to Sheets. Upon consent, Make and Gmail process the email and report summary. Google Sheets stores the recipient, role, score, timestamp and delivery status. The raw resume and job description are excluded from email and Sheets.</p>
  </main>;
}
