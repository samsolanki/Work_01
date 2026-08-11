import type { Finding } from "../types";

export function checkHtmlLeaks(html: string): Finding[] {
  const findings: Finding[] = [];

  // HTML comments with sensitive info
  const commentRegex = /<!--([\s\S]*?)-->/g;
  let match: RegExpExecArray | null;

  while ((match = commentRegex.exec(html)) !== null) {
    const comment = match[1];
    if (
      /password|secret|api[_-]?key|token|TODO.*fix|debug|staging/i.test(comment)
    ) {
      findings.push({
        id: `html-comment-leak-${findings.length}`,
        title: "Sensitive info in HTML comment",
        severity: "medium",
        category: "Information Disclosure",
        description:
          "HTML comments are visible in page source. Sensitive notes or credentials may be exposed.",
        evidence: `<!-- ${comment.trim().slice(0, 80)}... -->`,
        fix: "Remove comments containing sensitive information before deploying to production.",
      });
    }
  }

  // Debug/development markers
  if (/react-devtools|__REACT_DEVTOOLS|webpack-internal/i.test(html)) {
    findings.push({
      id: "html-dev-mode",
      title: "Development mode indicators in production",
      severity: "low",
      category: "Information Disclosure",
      description:
        "Development tooling markers found in page source. This confirms dev builds may be deployed.",
      evidence: "React/webpack dev markers detected",
      fix: "Build for production (npm run build) before deploying. Disable source maps in production.",
    });
  }

  // Email addresses (potential PII leak in static pages)
  const emailMatch = html.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
  );
  if (emailMatch && emailMatch.length > 3) {
    findings.push({
      id: "html-emails-exposed",
      title: "Multiple email addresses in page source",
      severity: "low",
      category: "Information Disclosure",
      description:
        "Several email addresses found in HTML. May be intentional but can attract spam/scraping.",
      evidence: `${emailMatch.length} emails found (e.g. ${emailMatch[0]})`,
      fix: "Use contact forms instead of plain email addresses, or obfuscate if display is required.",
    });
  }

  // Source maps exposed
  if (/\.map['"]\s*$/m.test(html) || /sourceMappingURL=/i.test(html)) {
    findings.push({
      id: "html-sourcemaps",
      title: "Source maps referenced in production",
      severity: "medium",
      category: "Information Disclosure",
      description:
        "Source maps expose your original source code structure to anyone who requests them.",
      evidence: "sourceMappingURL reference found",
      fix: "Disable source map generation in production builds, or block .map files in server config.",
    });
  }

  return findings;
}
