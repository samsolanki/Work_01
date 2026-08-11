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

- **Security headers** — HSTS, CSP, X-Frame-Options, and more
- **Exposed secrets** — API keys, tokens, and credentials in JS bundles
- **Database exposure** — Supabase RLS and Firebase rule gaps
- **Auth & CORS** — Misconfigured auth patterns, open CORS, exposed paths

## Architecture

```
src/
├── app/                  # Next.js pages + API routes
│   ├── api/scan/         # POST start scan, GET poll results
│   ├── scan/[id]/        # Results page
│   └── pricing/          # Pricing tiers
├── components/           # UI components
└── lib/
    ├── db.ts             # SQLite persistence
    └── scanner/          # Scan engine + checks
```

## Roadmap

- [ ] Stripe billing for Pro tier
- [ ] BullMQ + Redis job queue
- [ ] Playwright for SPA crawling
- [ ] Weekly monitoring + alerts
- [ ] MCP integration for Cursor/Claude

## License

Private — all rights reserved.
