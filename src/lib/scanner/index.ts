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
import { checkStorageSecrets } from "./checks/storage";
import { loadPageContext } from "./crawler";
import { calculateScore } from "./scoring";
import type { ScanResult, Finding } from "./types";

const USER_AGENT = "VibeScan/1.0 (+https://vibescan.dev; security scanner)";

function normalizeUrl(input: string): string {
  let url = input.trim();

  if (
    /^[a-z][a-z0-9+.-]*:/i.test(url) &&
    !url.startsWith("http://") &&
    !url.startsWith("https://")
  ) {
    throw new Error("Only HTTP and HTTPS URLs are supported");
  }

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

export type ProgressCallback = (progress: number, message: string) => void;

export async function runScan(
  inputUrl: string,
  onProgress?: ProgressCallback
): Promise<ScanResult> {
  const start = Date.now();
  const url = normalizeUrl(inputUrl);
  let checksRun = 0;
  const allFindings: Finding[] = [];

  onProgress?.(5, "Launching browser for deep SPA crawl...");
  const ctx = await loadPageContext(url);
  checksRun++;

  onProgress?.(20, "Analyzing security headers...");
  const headerFindings = await checkSecurityHeaders(ctx.url, ctx.headers);
  allFindings.push(...headerFindings);
  checksRun++;

  const cookieFindings = checkCookieSecurity(ctx.headers, ctx.url);
  allFindings.push(...cookieFindings);
  checksRun++;

  const htmlLeakFindings = checkHtmlLeaks(ctx.html);
  allFindings.push(...htmlLeakFindings);
  checksRun++;

  const mixedContentFindings = checkMixedContent(ctx.html, ctx.url);
  allFindings.push(...mixedContentFindings);
  checksRun++;

  onProgress?.(35, "Scanning JavaScript bundles for secrets...");
  const scriptUrls = [
    ...new Set([
      ...ctx.scriptUrls,
      ...(await extractScriptUrls(ctx.html, ctx.url)),
    ]),
  ];

  const scriptFindings = await fetchAndScanScripts(scriptUrls);
  allFindings.push(...scriptFindings);
  checksRun++;

  for (const content of ctx.scriptContents) {
    const idx = ctx.scriptContents.indexOf(content);
    const name =
      scriptUrls[idx]?.split("/").pop()?.split("?")[0] || "bundle.js";
    allFindings.push(...scanContentForSecrets(content, name));
  }
  checksRun++;

  const inlineFindings = scanContentForSecrets(ctx.html, "index.html");
  allFindings.push(...inlineFindings);
  checksRun++;

  if (ctx.storageData) {
    onProgress?.(50, "Checking browser storage for secrets...");
    allFindings.push(...checkStorageSecrets(ctx.storageData));
    checksRun++;
  }

  const scriptContents = ctx.scriptContents.length
    ? ctx.scriptContents
    : await fetchScriptContents(scriptUrls.slice(0, 8));

  onProgress?.(65, "Checking database exposure...");
  const supabaseFindings = await checkSupabaseExposure(
    ctx.html,
    scriptContents
  );
  allFindings.push(...supabaseFindings);
  checksRun++;

  const firebaseFindings = checkFirebaseExposure(ctx.html, scriptContents);
  allFindings.push(...firebaseFindings);
  checksRun++;

  onProgress?.(80, "Testing CORS and auth patterns...");
  const corsFindings = await checkCors(ctx.url);
  allFindings.push(...corsFindings);
  checksRun++;

  const pathFindings = await checkExposedPaths(ctx.url);
  allFindings.push(...pathFindings);
  checksRun++;

  const authFindings = checkAuthPatterns(ctx.html);
  allFindings.push(...authFindings);
  checksRun++;

  const findings = sortFindings(dedupeFindings(allFindings));
  const { score, grade } = calculateScore(findings);

  onProgress?.(100, "Scan complete");

  return {
    url: ctx.url,
    score,
    grade,
    findings,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - start,
    checksRun,
    scanMode: ctx.scanMode,
  };
}

async function fetchScriptContents(scriptUrls: string[]): Promise<string[]> {
  const contents: string[] = [];
  for (const scriptUrl of scriptUrls) {
    try {
      const res = await fetch(scriptUrl, {
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": USER_AGENT },
      });
      if (res.ok) contents.push(await res.text());
    } catch {
      // skip
    }
  }
  return contents;
}

export { normalizeUrl };
export { compareScans } from "./compare";
