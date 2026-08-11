import { ScanForm } from "@/components/ScanForm";

const CHECKS = [
  {
    title: "Deep SPA crawl",
    desc: "Playwright renders React/Vue apps and captures dynamic JS bundles",
  },
  {
    title: "Database rules",
    desc: "Supabase RLS and Firebase security rule gaps",
  },
  {
    title: "Security headers",
    desc: "HSTS, CSP, X-Frame-Options, and cookie flags",
  },
  {
    title: "Auth & CORS",
    desc: "Misconfigured auth patterns and open CORS",
  },
  {
    title: "Info leaks",
    desc: "Source maps, HTML comments, mixed content",
  },
  {
    title: "Exposed paths",
    desc: ".env, .git, and unprotected admin endpoints",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="max-w-3xl mx-auto px-4 pt-20 pb-16 text-center">
        <p className="text-emerald-600 dark:text-emerald-400 text-sm font-medium mb-4">
          Built for Lovable · Bolt · Cursor · Replit · v0
        </p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mb-5 leading-tight">
          Ship fast with AI.
          <br />
          <span className="text-zinc-400">Don&apos;t get hacked doing it.</span>
        </h1>
        <p className="text-lg text-zinc-500 dark:text-zinc-400 mb-10 max-w-xl mx-auto leading-relaxed">
          Paste your live app URL. Get a ranked list of real vulnerabilities
          with fixes your AI agent can paste straight back into the codebase.
        </p>

        <ScanForm />

        <p className="text-xs text-zinc-400 mt-4">
          Full report · No signup · Copy fixes to your AI tool · Results in ~1 min
        </p>
      </section>

      {/* What we check */}
      <section className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50">
        <div className="max-w-4xl mx-auto px-4 py-16">
          <h2 className="text-center text-sm font-medium text-zinc-500 uppercase tracking-wider mb-10">
            What we check
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {CHECKS.map((check) => (
              <div
                key={check.title}
                className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800"
              >
                <h3 className="font-semibold mb-1">{check.title}</h3>
                <p className="text-sm text-zinc-500">{check.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social proof placeholder */}
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-zinc-500 text-sm leading-relaxed">
          40–62% of AI-generated code ships with security vulnerabilities.
          VibeScan catches the issues AI coding tools never mention — exposed
          Supabase tables, leaked API keys, missing RLS, and open Firebase rules.
        </p>
      </section>
    </div>
  );
}
