import { NextRequest, NextResponse } from "next/server";
import { getScan } from "@/lib/db";
import { countBySeverity } from "@/lib/scanner/scoring";
import { compareScans } from "@/lib/scanner/compare";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const scan = getScan(id);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  if (scan.status === "completed" && scan.result) {
    const counts = countBySeverity(scan.result.findings);

    let parentScan = null;
    let comparison = null;

    if (scan.parent_scan_id) {
      const parent = getScan(scan.parent_scan_id);
      if (parent?.result) {
        parentScan = {
          id: parent.id,
          score: parent.result.score,
          grade: parent.result.grade,
          scannedAt: parent.result.scannedAt,
          findingCount: parent.result.findings.length,
        };
        comparison = compareScans(parent.result, scan.result);
      }
    }

    return NextResponse.json({
      id: scan.id,
      url: scan.url,
      status: scan.status,
      progress: scan.progress,
      parentScanId: scan.parent_scan_id,
      parentScan,
      comparison,
      result: {
        ...scan.result,
        severityCounts: counts,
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
    parentScanId: scan.parent_scan_id,
  });
}
