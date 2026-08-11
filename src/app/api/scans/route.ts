import { NextResponse } from "next/server";
import { getRecentScans } from "@/lib/db";
import { countBySeverity } from "@/lib/scanner/scoring";

export async function GET() {
  const scans = getRecentScans(50);

  const summaries = scans.map((scan) => ({
    id: scan.id,
    url: scan.url,
    status: scan.status,
    created_at: scan.created_at,
    score: scan.result?.score ?? null,
    grade: scan.result?.grade ?? null,
    findingCount: scan.result?.findings.length ?? 0,
    severityCounts: scan.result
      ? countBySeverity(scan.result.findings)
      : null,
    error: scan.error,
  }));

  return NextResponse.json({ scans: summaries });
}
