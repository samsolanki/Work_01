import type { Finding } from "../types";

export function checkCookieSecurity(
  headers: Headers,
  url: string
): Finding[] {
  const findings: Finding[] = [];
  const setCookieHeaders = headers.getSetCookie?.() ?? [];

  // Fallback for environments without getSetCookie
  const raw = headers.get("set-cookie");
  const cookies =
    setCookieHeaders.length > 0
      ? setCookieHeaders
      : raw
        ? [raw]
        : [];

  for (const cookie of cookies) {
    const name = cookie.split("=")[0]?.trim() || "unknown";
    const lower = cookie.toLowerCase();

    const isSession =
      /session|token|auth|jwt|sid/i.test(name) ||
      /session|token|auth/i.test(cookie);

    if (!isSession) continue;

    if (!lower.includes("httponly")) {
      findings.push({
        id: `cookie-no-httponly-${name}`,
        title: `Session cookie "${name}" missing HttpOnly flag`,
        severity: "high",
        category: "Cookies",
        description:
          "Session cookies without HttpOnly can be stolen via XSS attacks using document.cookie.",
        evidence: `Set-Cookie: ${cookie.slice(0, 80)}...`,
        fix: `Set HttpOnly on session cookies: Set-Cookie: ${name}=...; HttpOnly; Secure; SameSite=Lax`,
      });
    }

    if (!lower.includes("secure") && url.startsWith("https://")) {
      findings.push({
        id: `cookie-no-secure-${name}`,
        title: `Session cookie "${name}" missing Secure flag`,
        severity: "medium",
        category: "Cookies",
        description:
          "Cookies without Secure can be transmitted over unencrypted HTTP connections.",
        evidence: `Set-Cookie: ${cookie.slice(0, 80)}...`,
        fix: `Add Secure flag: Set-Cookie: ${name}=...; Secure; HttpOnly; SameSite=Lax`,
      });
    }

    if (!lower.includes("samesite")) {
      findings.push({
        id: `cookie-no-samesite-${name}`,
        title: `Session cookie "${name}" missing SameSite attribute`,
        severity: "medium",
        category: "Cookies",
        description:
          "Without SameSite, cookies may be sent in cross-site requests (CSRF risk).",
        evidence: `Set-Cookie: ${cookie.slice(0, 80)}...`,
        fix: `Add SameSite=Lax or SameSite=Strict to session cookies.`,
      });
    }
  }

  return findings;
}
