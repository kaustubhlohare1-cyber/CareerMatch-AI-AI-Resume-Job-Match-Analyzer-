import Link from "next/link";

export default function Privacy() {
  return <main className="mx-auto max-w-2xl px-6 py-16">
    <Link href="/" className="text-indigo-300 underline">CareerMatch AI</Link>
    <h1 className="mt-6 text-4xl font-bold">Privacy</h1>
    <p className="mt-5 text-slate-300">Use the fictional sample for this demo. The app sends the form to its Vercel-hosted endpoint to check it against the sample. It does not store the submitted documents or send them to an AI provider.</p>
  </main>;
}
