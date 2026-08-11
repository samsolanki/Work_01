import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import {
  createScan,
  updateScanProgress,
  completeScan,
  failScan,
  getScan,
} from "@/lib/db";
import { runScan, normalizeUrl } from "@/lib/scanner";

const scanSchema = z.object({
  url: z.string().min(3).max(2048),
  confirmed: z.literal(true, {
    message: "You must confirm you own or have permission to scan this URL",
  }),
  parentScanId: z.string().uuid().optional(),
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

    if (parsed.data.parentScanId) {
      const parent = getScan(parsed.data.parentScanId);
      if (!parent) {
        return NextResponse.json(
          { error: "Previous scan not found" },
          { status: 404 }
        );
      }
    }

    const id = uuidv4();
    createScan(id, normalizedUrl, parsed.data.parentScanId);

    executeScan(id, normalizedUrl);

    return NextResponse.json({
      id,
      url: normalizedUrl,
      parentScanId: parsed.data.parentScanId,
    });
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

async function executeScan(id: string, url: string) {
  try {
    const result = await runScan(url, (progress, message) => {
      updateScanProgress(id, progress, message);
    });
    completeScan(id, result);
  } catch (err) {
    failScan(id, err instanceof Error ? err.message : "Scan failed");
  }
}
