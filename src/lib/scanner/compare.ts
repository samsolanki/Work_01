import type { Finding, ScanComparison, ScanResult } from "./types";

function findingKey(f: Finding): string {
  return `${f.title}:${f.severity}`;
}

export function compareScans(
  previous: ScanResult,
  current: ScanResult
): ScanComparison {
  const prevKeys = new Set(previous.findings.map(findingKey));
  const currKeys = new Set(current.findings.map(findingKey));

  const fixed = previous.findings.filter((f) => !currKeys.has(findingKey(f)));
  const newFindings = current.findings.filter(
    (f) => !prevKeys.has(findingKey(f))
  );
  const unchangedCount = current.findings.filter((f) =>
    prevKeys.has(findingKey(f))
  ).length;

  return {
    scoreDelta: current.score - previous.score,
    gradeBefore: previous.grade,
    gradeAfter: current.grade,
    fixed,
    newFindings,
    unchangedCount,
  };
}
