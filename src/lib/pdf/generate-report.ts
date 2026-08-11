import { jsPDF } from "jspdf";
import type { ScanResult, Finding } from "@/lib/scanner/types";

const SEVERITY_COLORS: Record<string, [number, number, number]> = {
  critical: [220, 38, 38],
  high: [234, 88, 12],
  medium: [202, 138, 4],
  low: [37, 99, 235],
};

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 3) + "...";
}

function wrapText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

export function generateScanPdf(result: ScanResult): Buffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  function ensureSpace(needed: number) {
    const pageHeight = doc.internal.pageSize.getHeight();
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  }

  // Header
  doc.setFillColor(16, 185, 129);
  doc.rect(0, 0, pageWidth, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("VibeScan Security Report", margin, 18);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Security scanner for AI-built apps", margin, 26);

  y = 44;
  doc.setTextColor(30, 30, 30);

  // Summary box
  doc.setDrawColor(220, 220, 220);
  doc.setFillColor(250, 250, 250);
  doc.roundedRect(margin, y, contentWidth, 36, 3, 3, "FD");

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Target URL", margin + 5, y + 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(truncate(result.url, 90), margin + 5, y + 16);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("Security Score", margin + 5, y + 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(20);
  doc.setTextColor(16, 185, 129);
  doc.text(`${result.score}/100`, margin + 40, y + 27);
  doc.setFontSize(12);
  doc.text(`Grade ${result.grade}`, margin + 75, y + 27);

  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  const scannedDate = new Date(result.scannedAt).toLocaleString();
  doc.text(
    `Scanned: ${scannedDate} · ${result.checksRun} checks · ${(result.durationMs / 1000).toFixed(1)}s · Mode: ${result.scanMode ?? "fetch"}`,
    margin + contentWidth - 5,
    y + 34,
    { align: "right" }
  );

  y += 46;
  doc.setTextColor(30, 30, 30);

  // Severity summary
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of result.findings) counts[f.severity]++;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Severity Summary", margin, y);
  y += 8;

  const barWidth = contentWidth / 4 - 3;
  (["critical", "high", "medium", "low"] as const).forEach((sev, i) => {
    const x = margin + i * (barWidth + 4);
    const color = SEVERITY_COLORS[sev];
    doc.setFillColor(color[0], color[1], color[2]);
    doc.roundedRect(x, y, barWidth, 18, 2, 2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(String(counts[sev]), x + barWidth / 2, y + 10, { align: "center" });
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.text(sev.toUpperCase(), x + barWidth / 2, y + 15, { align: "center" });
  });

  y += 28;
  doc.setTextColor(30, 30, 30);

  // Findings
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(`Findings (${result.findings.length})`, margin, y);
  y += 10;

  result.findings.forEach((finding: Finding, index: number) => {
    ensureSpace(50);

    const color = SEVERITY_COLORS[finding.severity];
    doc.setFillColor(color[0], color[1], color[2]);
    doc.roundedRect(margin, y, contentWidth, 8, 1, 1, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(
      `#${index + 1}  ${finding.severity.toUpperCase()}  ·  ${finding.category}`,
      margin + 3,
      y + 5.5
    );
    y += 12;

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    y = wrapText(doc, finding.title, margin, y, contentWidth, 5) + 2;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(80, 80, 80);
    y = wrapText(doc, finding.description, margin, y, contentWidth, 4.5) + 3;

    if (finding.evidence) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(100, 100, 100);
      doc.text("Evidence:", margin, y);
      y += 4;
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(60, 60, 60);
      y = wrapText(
        doc,
        truncate(finding.evidence, 200),
        margin,
        y,
        contentWidth,
        4
      );
      y += 3;
    }

    doc.setFillColor(236, 253, 245);
    const fixStartY = y;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(16, 120, 80);
    doc.text("Recommended Fix:", margin + 3, y + 5);
    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(20, 100, 60);
    const fixEndY = wrapText(doc, finding.fix, margin + 3, y, contentWidth - 6, 4.5);
    const boxHeight = fixEndY - fixStartY + 4;
    doc.setDrawColor(167, 243, 208);
    doc.roundedRect(margin, fixStartY, contentWidth, boxHeight, 2, 2, "S");
    y = fixEndY + 8;
  });

  // Footer on last page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `VibeScan · Page ${i} of ${pageCount} · Read-only security assessment · Only scan apps you own`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" }
    );
  }

  return Buffer.from(doc.output("arraybuffer"));
}
