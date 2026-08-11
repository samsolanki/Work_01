# VibeScan

Security scanner for AI-built apps. Paste a URL, get ranked vulnerabilities with copy-paste fixes.

**"Ship fast with AI. Don't get hacked doing it."**

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and paste any app URL you own.

## What it scans

- **Security headers** — HSTS, CSP, X-Frame-Options, cookie flags
- **Exposed secrets** — API keys, tokens, and credentials in JS bundles
- **Database exposure** — Supabase RLS and Firebase rule gaps
- **Auth & CORS** — Misconfigured auth patterns, open CORS, exposed paths
- **Info leaks** — Source maps, HTML comments, mixed content

## Features

- Full vulnerability report with severity scoring
- Copy individual fixes or entire report for AI coding tools
- Scan history dashboard
- Filter findings by severity

## Architecture

```
src/
├── app/
│   ├── api/scan/         # POST start scan, GET poll results
│   ├── api/scans/        # GET scan history
│   ├── scan/[id]/        # Results page
│   └── history/          # Scan history
├── components/
└── lib/scanner/          # Scan engine + checks
```

## Roadmap

- [ ] Playwright for deep SPA crawling
- [ ] Weekly monitoring + alerts
- [ ] MCP integration for Cursor/Claude
- [ ] Stripe billing (when ready)

## License

Private — all rights reserved.
