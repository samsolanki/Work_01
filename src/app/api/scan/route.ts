import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import { createScan, updateScanProgress, completeScan, failScan } from "@/lib/db";
import { runScan, normalizeUrl } from "@/lib/scanner";

const scanSchema = z.object({
  url: z.string().min(3).max(2048),
  confirmed: z.literal(true, {
    message: "You must confirm you own or have permission to scan this URL",
  }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = scanSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    let normalizedUrl: string;
    try {
      normalizedUrl = normalizeUrl(parsed.data.url);
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }

    const id = uuidv4();
    createScan(id, normalizedUrl);

    // Run scan asynchronously (fire-and-forget within same process)
    executeScan(id, normalizedUrl);

    return NextResponse.json({ id, url: normalizedUrl });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function executeScan(id: string, url: string) {
  try {
    updateScanProgress(id, 10, "Fetching page...");
    updateScanProgress(id, 30, "Analyzing security headers...");
    updateScanProgress(id, 50, "Scanning JavaScript bundles for secrets...");
    updateScanProgress(id, 70, "Checking database exposure...");
    updateScanProgress(id, 85, "Testing CORS and auth patterns...");

    const result = await runScan(url);
    completeScan(id, result);
  } catch (err) {
    failScan(id, err instanceof Error ? err.message : "Scan failed");
  }
}
