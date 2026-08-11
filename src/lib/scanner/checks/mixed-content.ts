import type { Finding } from "../types";

export function checkMixedContent(html: string, pageUrl: string): Finding[] {
  if (!pageUrl.startsWith("https://")) return [];

  const findings: Finding[] = [];
  const insecurePatterns = [
    { regex: /src=["']http:\/\/[^"']+["']/gi, type: "script/image" },
    { regex: /href=["']http:\/\/[^"']+["']/gi, type: "stylesheet/link" },
    { regex: /url\(["']?http:\/\/[^"')]+["']?\)/gi, type: "CSS resource" },
  ];

  for (const { regex, type } of insecurePatterns) {
    const matches = html.match(regex);
    if (matches && matches.length > 0) {
      findings.push({
        id: `mixed-content-${type}`,
        title: `Mixed content: insecure HTTP ${type} on HTTPS page`,
        severity: "medium",
        category: "Transport",
        description:
          "Loading HTTP resources on an HTTPS page weakens security and may be blocked by browsers.",
        evidence: matches[0].slice(0, 100),
        fix: "Change all resource URLs to HTTPS or use protocol-relative paths. Audit third-party embeds.",
      });
      break; // one finding per category is enough
    }
  }

  return findings;
}
