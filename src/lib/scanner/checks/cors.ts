import type { Finding } from "../types";

export async function checkCors(url: string): Promise<Finding[]> {
  const findings: Finding[] = [];

  try {
    const origin = new URL(url).origin;

    const res = await fetch(url, {
      method: "OPTIONS",
      headers: {
        Origin: "https://evil-vibescan-test.example",
        "Access-Control-Request-Method": "POST",
      },
      signal: AbortSignal.timeout(8000),
    });

    const acao = res.headers.get("access-control-allow-origin");

    if (acao === "*") {
      findings.push({
        id: "cors-wildcard",
        title: "CORS allows any origin (*)",
        severity: "high",
        category: "CORS",
        description:
          "Access-Control-Allow-Origin is set to *. Any website can make authenticated cross-origin requests to your API.",
        evidence: "Access-Control-Allow-Origin: *",
        fix: "Replace * with your specific domain(s): Access-Control-Allow-Origin: https://yourdomain.com",
      });
    } else if (acao === "https://evil-vibescan-test.example") {
      findings.push({
        id: "cors-reflects-origin",
        title: "CORS reflects arbitrary origins",
        severity: "critical",
        category: "CORS",
        description:
          "The server reflects any Origin header back. Attackers can make cross-origin requests with user credentials.",
        evidence: `Reflected origin: ${acao}`,
        fix: "Validate the Origin header against an allowlist of your domains before setting Access-Control-Allow-Origin.",
      });
    }
  } catch {
    // CORS preflight not supported — not necessarily a finding
  }

  // Check if site is HTTP only
  if (url.startsWith("http://") && !url.includes("localhost")) {
    findings.push({
      id: "no-https",
      title: "Site served over HTTP",
      severity: "critical",
      category: "Transport",
      description:
        "Your app is not using HTTPS. All traffic including credentials can be intercepted.",
      evidence: url,
      fix: "Enable HTTPS via your hosting provider (Vercel, Netlify, etc. usually provide this free). Force redirect HTTP → HTTPS.",
    });
  }

  return findings;
}
