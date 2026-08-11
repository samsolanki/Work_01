import type { Finding } from "../types";

const SECURITY_HEADERS: {
  name: string;
  severity: Finding["severity"];
  description: string;
  fix: string;
}[] = [
  {
    name: "strict-transport-security",
    severity: "high",
    description:
      "HSTS is missing. Browsers won't enforce HTTPS, leaving users vulnerable to downgrade attacks.",
    fix: 'Add header: Strict-Transport-Security: max-age=31536000; includeSubDomains',
  },
  {
    name: "content-security-policy",
    severity: "medium",
    description:
      "No Content-Security-Policy header. XSS attacks have fewer browser-level restrictions.",
    fix: "Add a CSP header tailored to your app's script/style sources. Start with: default-src 'self'",
  },
  {
    name: "x-frame-options",
    severity: "medium",
    description:
      "X-Frame-Options is missing. Your app may be embeddable in clickjacking attacks.",
    fix: "Add header: X-Frame-Options: DENY (or SAMEORIGIN if you need iframes)",
  },
  {
    name: "x-content-type-options",
    severity: "low",
    description:
      "X-Content-Type-Options is missing. Browsers may MIME-sniff responses incorrectly.",
    fix: "Add header: X-Content-Type-Options: nosniff",
  },
  {
    name: "referrer-policy",
    severity: "low",
    description:
      "Referrer-Policy is missing. URLs with sensitive query params may leak to third parties.",
    fix: "Add header: Referrer-Policy: strict-origin-when-cross-origin",
  },
  {
    name: "permissions-policy",
    severity: "low",
    description:
      "Permissions-Policy is missing. Browser features (camera, mic, geolocation) aren't restricted.",
    fix: 'Add header: Permissions-Policy: camera=(), microphone=(), geolocation=()',
  },
];

export async function checkSecurityHeaders(
  url: string,
  headers: Headers
): Promise<Finding[]> {
  const findings: Finding[] = [];
  const normalized = new Map<string, string>();

  headers.forEach((value, key) => {
    normalized.set(key.toLowerCase(), value);
  });

  for (const check of SECURITY_HEADERS) {
    if (!normalized.has(check.name)) {
      findings.push({
        id: `header-${check.name}`,
        title: `Missing ${check.name.toUpperCase()} header`,
        severity: check.severity,
        category: "Security Headers",
        description: check.description,
        evidence: `No ${check.name} header found on ${url}`,
        fix: check.fix,
      });
    }
  }

  // Check for server info leakage
  const server = normalized.get("server") || normalized.get("x-powered-by");
  if (server) {
    findings.push({
      id: "header-server-leak",
      title: "Server technology exposed",
      severity: "low",
      category: "Information Disclosure",
      description:
        "Server or framework version is exposed in response headers, helping attackers fingerprint your stack.",
      evidence: server.slice(0, 120),
      fix: "Remove or genericize Server and X-Powered-By headers in your hosting config.",
    });
  }

  return findings;
}
