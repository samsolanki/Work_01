import { NextRequest, NextResponse } from "next/server";
import { getScan } from "@/lib/db";
import { generateScanPdf } from "@/lib/pdf/generate-report";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const scan = getScan(id);

  if (!scan) {
    return NextResponse.json({ error: "Scan not found" }, { status: 404 });
  }

  if (scan.status !== "completed" || !scan.result) {
    return NextResponse.json(
      { error: "Scan not completed yet" },
      { status: 400 }
    );
  }

  try {
    const pdfBuffer = generateScanPdf(scan.result);
    const hostname = new URL(scan.result.url).hostname.replace(/\./g, "-");
    const date = new Date(scan.result.scannedAt).toISOString().slice(0, 10);
    const filename = `vibescan-${hostname}-${date}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(pdfBuffer.length),
      },
    });
  } catch (err) {
    console.error("PDF generation failed:", err);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
