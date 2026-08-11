import type { Finding } from "../types";

export function checkFirebaseExposure(
  html: string,
  scriptContents: string[]
): Finding[] {
  const findings: Finding[] = [];
  const allContent = [html, ...scriptContents].join("\n");

  const hasFirebase =
    /firebase/i.test(allContent) ||
    /firebaseapp\.com/i.test(allContent) ||
    /firestore/i.test(allContent);

  if (!hasFirebase) return findings;

  const projectMatch = allContent.match(
    /projectId\s*[:=]\s*['"]([^'"]+)['"]/i
  );
  const apiKeyMatch = allContent.match(/apiKey\s*[:=]\s*['"]([^'"]+)['"]/i);

  findings.push({
    id: "firebase-detected",
    title: "Firebase backend detected",
    severity: "low",
    category: "Database",
    description:
      "Your app uses Firebase. AI-generated apps often ship with permissive Firestore/RTDB rules.",
    evidence: projectMatch ? `Project: ${projectMatch[1]}` : "Firebase SDK detected",
    fix: "Review Firestore rules: deny all by default, then allow read/write only for authenticated users on their own documents.",
    references: ["https://firebase.google.com/docs/rules"],
  });

  if (apiKeyMatch) {
    findings.push({
      id: "firebase-api-key-client",
      title: "Firebase config exposed in client bundle",
      severity: "medium",
      category: "Database",
      description:
        "Firebase client config (including API key) is in your JavaScript. This is normal, but security depends entirely on your Firestore/Storage rules.",
      evidence: `apiKey: ${apiKeyMatch[1].slice(0, 8)}...`,
      fix: 'Set Firestore rules to: allow read, write: if false; then add specific rules per collection. Never use allow read, write: if true;',
      references: ["https://firebase.google.com/docs/rules/basics"],
    });
  }

  // Check for dangerous rule patterns in source (sometimes committed)
  if (/allow\s+read,\s*write:\s*if\s+true/i.test(allContent)) {
    findings.push({
      id: "firebase-open-rules",
      title: "Wide-open Firebase rules pattern detected",
      severity: "critical",
      category: "Database",
      description:
        'Found "allow read, write: if true" pattern — this gives anyone full database access.',
      evidence: "allow read, write: if true",
      fix: "Replace with authenticated-only rules immediately. This is the #1 vulnerability in vibe-coded Firebase apps.",
      references: ["https://firebase.google.com/docs/rules/basics"],
    });
  }

  return findings;
}
