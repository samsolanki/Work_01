import type { Finding } from "../types";

const SECRET_PATTERNS: {
  name: string;
  pattern: RegExp;
  severity: Finding["severity"];
  fix: string;
}[] = [
  {
    name: "OpenAI API Key",
    pattern: /sk-[a-zA-Z0-9]{20,}/g,
    severity: "critical",
    fix: "Remove the key from client-side code. Move API calls to a server-side route and use environment variables.",
  },
  {
    name: "Stripe Secret Key",
    pattern: /sk_(live|test)_[a-zA-Z0-9]{20,}/g,
    severity: "critical",
    fix: "Never expose Stripe secret keys in frontend bundles. Use Stripe.js with publishable keys only on the client.",
  },
  {
    name: "Stripe Publishable Key (verify usage)",
    pattern: /pk_(live|test)_[a-zA-Z0-9]{20,}/g,
    severity: "medium",
    fix: "Publishable keys are OK in frontend, but ensure no secret keys are bundled alongside them.",
  },
  {
    name: "AWS Access Key",
    pattern: /AKIA[0-9A-Z]{16}/g,
    severity: "critical",
    fix: "Rotate the exposed AWS key immediately. Use IAM roles or server-side credentials only.",
  },
  {
    name: "Supabase Service Role Key",
    pattern: /eyJ[a-zA-Z0-9_-]+\.eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g,
    severity: "critical",
    fix: "Service role keys must never be in client bundles. Use the anon key on frontend and enforce RLS.",
  },
  {
    name: "Generic API Key",
    pattern: /(?:api[_-]?key|apikey|secret[_-]?key)\s*[:=]\s*['"][a-zA-Z0-9_\-]{16,}['"]/gi,
    severity: "high",
    fix: "Move secrets to environment variables on the server. Never hardcode API keys in source.",
  },
  {
    name: "Private Key",
    pattern: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/g,
    severity: "critical",
    fix: "Private keys must never be in client bundles or public repos. Rotate immediately.",
  },
  {
    name: "Firebase API Key",
    pattern: /AIza[0-9A-Za-z\-_]{35}/g,
    severity: "medium",
    fix: "Firebase API keys in client code are expected, but ensure Firestore/RTDB security rules are properly locked down.",
  },
  {
    name: "JWT Token",
    pattern: /eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/g,
    severity: "high",
    fix: "Hardcoded JWTs in bundles may be long-lived credentials. Use short-lived tokens from auth flows.",
  },
];

function maskMatch(match: string): string {
  if (match.length <= 12) return "***";
  return match.slice(0, 6) + "..." + match.slice(-4);
}

export function scanContentForSecrets(
  content: string,
  source: string
): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();

  for (const { name, pattern, severity, fix } of SECRET_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(content)) !== null) {
      const key = `${name}:${match[0].slice(0, 20)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      // Skip obvious false positives for JWT in Supabase anon keys (handled separately)
      if (name === "Supabase Service Role Key" && match[0].length < 100) continue;

      findings.push({
        id: `secret-${source}-${findings.length}`,
        title: `${name} detected in ${source}`,
        severity,
        category: "Exposed Secrets",
        description: `A potential ${name} was found in publicly accessible JavaScript. Attackers can extract this from your bundle.`,
        evidence: maskMatch(match[0]),
        fix,
      });
    }
  }

  return findings;
}

export async function extractScriptUrls(html: string, baseUrl: string): Promise<string[]> {
  const urls: string[] = [];
  const scriptRegex = /<script[^>]+src=["']([^"']+)["']/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const resolved = new URL(match[1], baseUrl).href;
      if (resolved.startsWith("http")) urls.push(resolved);
    } catch {
      // skip invalid URLs
    }
  }

  // modulepreload, prefetch, and preload links
  const linkRegex =
    /<link[^>]+(?:href=["']([^"']+\.js[^"']*)["']|rel=["'](?:modulepreload|preload)["'][^>]+href=["']([^"']+)["'])/gi;
  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1] || match[2];
    if (!href) continue;
    try {
      const resolved = new URL(href, baseUrl).href;
      if (resolved.startsWith("http") && !urls.includes(resolved))
        urls.push(resolved);
    } catch {
      // skip
    }
  }

  // importmap entries
  const importMapMatch = html.match(
    /<script[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (importMapMatch) {
    try {
      const map = JSON.parse(importMapMatch[1]) as {
        imports?: Record<string, string>;
      };
      for (const val of Object.values(map.imports ?? {})) {
        try {
          const resolved = new URL(val, baseUrl).href;
          if (resolved.startsWith("http") && !urls.includes(resolved))
            urls.push(resolved);
        } catch {
          // skip
        }
      }
    } catch {
      // invalid JSON
    }
  }

  return urls.slice(0, 20); // cap to avoid abuse
}

export async function fetchAndScanScripts(
  scriptUrls: string[]
): Promise<Finding[]> {
  const findings: Finding[] = [];

  for (const scriptUrl of scriptUrls) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(scriptUrl, {
        signal: controller.signal,
        headers: { "User-Agent": "VibeScan/1.0 Security Scanner" },
      });
      clearTimeout(timeout);

      if (!res.ok) continue;

      const content = await res.text();
      if (content.length > 2_000_000) continue; // skip huge bundles

      const scriptFindings = scanContentForSecrets(
        content,
        new URL(scriptUrl).pathname.split("/").pop() || "bundle.js"
      );
      findings.push(...scriptFindings);
    } catch {
      // skip unreachable scripts
    }
  }

  return findings;
}
