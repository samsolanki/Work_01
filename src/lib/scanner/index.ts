import { checkSecurityHeaders } from "./checks/headers";
import {
  extractScriptUrls,
  fetchAndScanScripts,
  scanContentForSecrets,
} from "./checks/secrets";
import { checkSupabaseExposure } from "./checks/supabase";
import { checkFirebaseExposure } from "./checks/firebase";
import { checkCors } from "./checks/cors";
import { checkExposedPaths, checkAuthPatterns } from "./checks/auth";
import { checkCookieSecurity } from "./checks/cookies";
import { checkHtmlLeaks } from "./checks/html-leaks";
import { checkMixedContent } from "./checks/mixed-content";
import { calculateScore } from "./scoring";
import type { ScanResult, Finding } from "./types";

const USER_AGENT = "VibeScan/1.0 (+https://vibescan.dev; security scanner)";

function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    url = "https://" + url;
  }
  const parsed = new URL(url);
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported");
  }
  return parsed.href;
}

function dedupeFindings(findings: Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((f) => {
    const key = `${f.title}:${f.severity}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function sortFindings(findings: Finding[]): Finding[] {
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  return [...findings].sort(
    (a, b) => order[a.severity] - order[b.severity]
  );
}

export async function runScan(inputUrl: string): Promise<ScanResult> {
  const start = Date.now();
  const url = normalizeUrl(inputUrl);
  let checksRun = 0;
  const allFindings: Finding[] = [];

  // Fetch main page
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let html = "";
  let responseHeaders: Headers;

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT },
      redirect: "follow",
    });
    clearTimeout(timeout);
    responseHeaders = res.headers;
    html = await res.text();
    checksRun++;
  } catch (err) {
    clearTimeout(timeout);
    throw new Error(
      `Could not reach ${url}. Make sure the URL is correct and publicly accessible.`
    );
  }

  // 1. Security headers
  const headerFindings = await checkSecurityHeaders(url, responseHeaders);
  allFindings.push(...headerFindings);
  checksRun++;

  // 1b. Cookie security
  const cookieFindings = checkCookieSecurity(responseHeaders, url);
  allFindings.push(...cookieFindings);
  checksRun++;

  // 1c. HTML leaks & mixed content
  const htmlLeakFindings = checkHtmlLeaks(html);
  allFindings.push(...htmlLeakFindings);
  checksRun++;

  const mixedContentFindings = checkMixedContent(html, url);
  allFindings.push(...mixedContentFindings);
  checksRun++;

  // 2. Extract and scan JS bundles
  const scriptUrls = await extractScriptUrls(html, url);
  checksRun++;

  const scriptFindings = await fetchAndScanScripts(scriptUrls);
  allFindings.push(...scriptFindings);
  checksRun++;

  // Also scan inline scripts and HTML
  const inlineFindings = scanContentForSecrets(html, "index.html");
  allFindings.push(...inlineFindings);
  checksRun++;

  // Fetch script contents for backend detection
  const scriptContents: string[] = [];
  for (const scriptUrl of scriptUrls.slice(0, 5)) {
    try {
      const res = await fetch(scriptUrl, {
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": USER_AGENT },
      });
      if (res.ok) scriptContents.push(await res.text());
    } catch {
      // skip
    }
  }

  // 3. Supabase checks
  const supabaseFindings = await checkSupabaseExposure(html, scriptContents);
  allFindings.push(...supabaseFindings);
  checksRun++;

  // 4. Firebase checks
  const firebaseFindings = checkFirebaseExposure(html, scriptContents);
  allFindings.push(...firebaseFindings);
  checksRun++;

  // 5. CORS
  const corsFindings = await checkCors(url);
  allFindings.push(...corsFindings);
  checksRun++;

  // 6. Exposed paths + auth patterns
  const pathFindings = await checkExposedPaths(url);
  allFindings.push(...pathFindings);
  checksRun++;

  const authFindings = checkAuthPatterns(html);
  allFindings.push(...authFindings);
  checksRun++;

  const findings = sortFindings(dedupeFindings(allFindings));
  const { score, grade } = calculateScore(findings);

  return {
    url,
    score,
    grade,
    findings,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - start,
    checksRun,
  };
}

export { normalizeUrl };
