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

  if (scan.status === "completed" && scan.result) {
    const counts = countBySeverity(scan.result.findings);

    return NextResponse.json({
      id: scan.id,
      url: scan.url,
      status: scan.status,
      progress: scan.progress,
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
  });
}
