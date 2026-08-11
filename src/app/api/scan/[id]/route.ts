import { NextRequest, NextResponse } from "next/server";
import { getScan } from "@/lib/db";
import { countBySeverity } from "@/lib/scanner/scoring";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const scan = getScan(id);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  const unlocked =
    _request.nextUrl.searchParams.get("unlocked") === "true";

  if (scan.status === "completed" && scan.result) {
    const counts = countBySeverity(scan.result.findings);

    if (!unlocked) {
      // Free tier: score + counts + preview of first finding
      return NextResponse.json({
        id: scan.id,
        url: scan.url,
        status: scan.status,
        progress: scan.progress,
        result: {
          url: scan.result.url,
          score: scan.result.score,
          grade: scan.result.grade,
          scannedAt: scan.result.scannedAt,
          durationMs: scan.result.durationMs,
          checksRun: scan.result.checksRun,
          severityCounts: counts,
          totalFindings: scan.result.findings.length,
          preview: scan.result.findings.slice(0, 1),
          locked: true,
        },
      });
    }

    return NextResponse.json({
      id: scan.id,
      url: scan.url,
      status: scan.status,
      progress: scan.progress,
      result: {
        ...scan.result,
        severityCounts: counts,
        locked: false,
      },
    });
  }

  return NextResponse.json({
    id: scan.id,
    url: scan.url,
    status: scan.status,
    progress: scan.progress,
    message: scan.message,
    error: scan.error,
  });
}
