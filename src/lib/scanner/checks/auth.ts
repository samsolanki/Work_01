import type { Finding } from "../types";

const AUTH_PATHS = [
  "/api/auth",
  "/login",
  "/signup",
  "/register",
  "/.env",
  "/.git/config",
  "/admin",
  "/api/users",
  "/api/admin",
  "/wp-admin",
  "/debug",
  "/api/debug",
];

export async function checkExposedPaths(baseUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  const origin = new URL(baseUrl).origin;

  for (const path of AUTH_PATHS) {
    try {
      const res = await fetch(`${origin}${path}`, {
        redirect: "manual",
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": "VibeScan/1.0 Security Scanner" },
      });

      if (path === "/.env" && res.status === 200) {
        const text = await res.text();
        if (text.includes("=") && (text.includes("KEY") || text.includes("SECRET"))) {
          findings.push({
            id: "exposed-env",
            title: ".env file publicly accessible",
            severity: "critical",
            category: "Exposed Secrets",
            description:
              "Your environment file is served publicly. All secrets in it are compromised.",
            evidence: `${origin}/.env returned 200`,
            fix: "Remove .env from public directory immediately. Rotate ALL secrets. Add .env to .gitignore and server block rules.",
          });
        }
      }

      if (path === "/.git/config" && res.status === 200) {
        findings.push({
          id: "exposed-git",
          title: ".git directory exposed",
          severity: "critical",
          category: "Information Disclosure",
          description:
            "Your Git repository is publicly accessible. Attackers can download your entire source code including secrets.",
          evidence: `${origin}/.git/config returned 200`,
          fix: "Block access to .git in your web server config. Never deploy with .git folder included.",
        });
      }

      if (path === "/admin" && res.status === 200) {
        const text = await res.text();
        if (!text.includes("login") && !text.includes("sign in")) {
          findings.push({
            id: "admin-no-auth",
            title: "Admin panel may lack authentication",
            severity: "high",
            category: "Authentication",
            description:
              "/admin endpoint returned 200 without redirecting to login.",
            evidence: `${origin}/admin returned 200`,
            fix: "Protect admin routes with authentication middleware. Require login before any admin UI renders.",
          });
        }
      }
    } catch {
      // path not reachable
    }
  }

  return findings;
}

export function checkAuthPatterns(html: string): Finding[] {
  const findings: Finding[] = [];

  // Client-side only auth checks (common anti-pattern)
  if (
    /localStorage\.(setItem|getItem)\(['"]?(token|auth|session)/i.test(html) &&
    !/httpOnly/i.test(html)
  ) {
    findings.push({
      id: "auth-localstorage",
      title: "Auth tokens stored in localStorage",
      severity: "medium",
      category: "Authentication",
      description:
        "Tokens in localStorage are accessible to any XSS attack. HttpOnly cookies are safer.",
      evidence: "localStorage token pattern detected",
      fix: "Store session tokens in HttpOnly, Secure, SameSite cookies set by your server. Never put JWTs in localStorage.",
    });
  }

  return findings;
}
