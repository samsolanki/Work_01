"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ScoreGauge } from "./ScoreGauge";
import { FindingCard } from "./FindingCard";
import { CopyButton } from "./CopyButton";
import { ScanComparisonView } from "./ScanComparison";
import type { Finding, Severity, ScanComparison } from "@/lib/scanner/types";

interface ScanData {
  id: string;
  url: string;
  status: string;
  progress: number;
  message?: string;
  error?: string;
  parentScanId?: string;
  parentScan?: {
    id: string;
    score: number;
    grade: string;
    scannedAt: string;
    findingCount: number;
  };
  comparison?: ScanComparison;
  result?: {
    url: string;
    score: number;
    grade: string;
    scannedAt: string;
    durationMs: number;
    checksRun: number;
    scanMode?: string;
    severityCounts?: Record<string, number>;
    findings?: Finding[];
  };
}

interface ScanResultsProps {
  scanId: string;
}

function buildFixesMarkdown(url: string, findings: Finding[]): string {
  let md = `# VibeScan Security Report\n\n`;
  md += `**URL:** ${url}\n`;
  md += `**Findings:** ${findings.length}\n\n`;
  md += `Paste this into your AI coding tool (Cursor, Lovable, Bolt, etc.) to fix these issues:\n\n---\n\n`;

  for (const [i, f] of findings.entries()) {
    md += `## ${i + 1}. [${f.severity.toUpperCase()}] ${f.title}\n\n`;
    md += `**Category:** ${f.category}\n\n`;
    md += `${f.description}\n\n`;
    if (f.evidence) md += `**Evidence:** \`${f.evidence}\`\n\n`;
    md += `**Fix:** ${f.fix}\n\n---\n\n`;
  }

  return md;
}

export function ScanResults({ scanId }: ScanResultsProps) {
  const [data, setData] = useState<ScanData | null>(null);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const [rescanning, setRescanning] = useState(false);
  const router = useRouter();

  const fetchScan = useCallback(async () => {
    const res = await fetch(`/api/scan/${scanId}`);
    if (res.ok) setData(await res.json());
  }, [scanId]);

  useEffect(() => {
    fetchScan();
    const interval = setInterval(() => {
      if (data?.status === "completed" || data?.status === "failed") {
        clearInterval(interval);
        return;
      }
      fetchScan();
    }, 1500);
    return () => clearInterval(interval);
  }, [fetchScan, data?.status]);

  async function handleRescan() {
    if (!data?.url) return;
    setRescanning(true);

    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: data.url,
          confirmed: true,
          parentScanId: scanId,
        }),
      });

      const result = await res.json();
      if (res.ok) {
        router.push(`/scan/${result.id}`);
      } else {
        setRescanning(false);
      }
    } catch {
      setRescanning(false);
    }
  }

  const filteredFindings = useMemo(() => {
    const findings = data?.result?.findings ?? [];
    if (filter === "all") return findings;
    return findings.filter((f) => f.severity === filter);
  }, [data?.result?.findings, filter]);

  if (!data) {
    return (
      <div className="flex flex-col items-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="mt-4 text-zinc-500">Loading scan...</p>
      </div>
    );
  }

  if (data.status === "failed") {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="text-4xl mb-4">⚠️</div>
        <h2 className="text-xl font-semibold mb-2">Scan failed</h2>
        <p className="text-zinc-500">{data.error}</p>
        <a
          href="/"
          className="inline-block mt-6 text-emerald-600 hover:text-emerald-700 font-medium"
        >
          Try another URL
        </a>
      </div>
    );
  }

  if (data.status !== "completed" || !data.result) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <h2 className="text-xl font-semibold mt-6 mb-2">Scanning...</h2>
        <p className="text-zinc-500 mb-4">{data.message || "Analyzing your app"}</p>
        <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-2">
          <div
            className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
            style={{ width: `${data.progress}%` }}
          />
        </div>
        <p className="text-xs text-zinc-400 mt-2">{data.progress}%</p>
      </div>
    );
  }

  const { result } = data;
  const counts = result.severityCounts ?? {};
  const allFindings = result.findings ?? [];
  const fixesMarkdown = buildFixesMarkdown(result.url, allFindings);
  const showComparison = data.comparison && data.parentScan;
  const newFindingKeys = new Set(
    data.comparison?.newFindings.map((f) => `${f.title}:${f.severity}`) ?? []
  );

  return (
    <div className="max-w-3xl mx-auto">
      <div className="text-center mb-10">
        <ScoreGauge score={result.score} grade={result.grade} />
        <p className="mt-4 text-zinc-500 text-sm break-all">{result.url}</p>
        <p className="text-zinc-400 text-xs mt-1">
          {result.checksRun} checks in {(result.durationMs / 1000).toFixed(1)}s
          {result.scanMode && (
            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
              {result.scanMode === "playwright" ? "Deep SPA crawl" : "Standard fetch"}
            </span>
          )}
        </p>
      </div>

      {showComparison && (
        <ScanComparisonView
          comparison={data.comparison!}
          parentScannedAt={data.parentScan!.scannedAt}
        />
      )}

      <div className="grid grid-cols-4 gap-3 mb-8">
        {(["critical", "high", "medium", "low"] as const).map((sev) => (
          <button
            key={sev}
            onClick={() => setFilter(filter === sev ? "all" : sev)}
            className={`text-center p-3 rounded-lg border transition-colors ${
              filter === sev
                ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
            }`}
          >
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {counts[sev] ?? 0}
            </p>
            <p className="text-xs text-zinc-500 capitalize">{sev}</p>
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-lg font-semibold">
          {allFindings.length} finding{allFindings.length !== 1 ? "s" : ""}
          {filter !== "all" && ` (${filter})`}
        </h2>
        <div className="flex gap-2 flex-wrap">
          {filter !== "all" && (
            <button
              onClick={() => setFilter("all")}
              className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 px-2 py-1.5"
            >
              Clear filter
            </button>
          )}
          <button
            onClick={handleRescan}
            disabled={rescanning}
            className="text-xs font-medium px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            {rescanning ? "Starting..." : "Re-scan & compare"}
          </button>
          <a
            href={`/api/scan/${scanId}/pdf`}
            download
            className="text-xs font-medium px-3 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            Download PDF
          </a>
          {allFindings.length > 0 && (
            <CopyButton
              text={fixesMarkdown}
              label="Copy all fixes"
              className="bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700"
            />
          )}
        </div>
      </div>

      <div className="space-y-4">
        {filteredFindings.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            {filter === "all"
              ? "No issues found — great job!"
              : `No ${filter} severity findings`}
          </div>
        ) : (
          filteredFindings.map((finding, i) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              index={i}
              isNew={newFindingKeys.has(`${finding.title}:${finding.severity}`)}
            />
          ))
        )}
      </div>

      <div className="mt-10 flex items-center justify-center gap-6">
        <a
          href="/"
          className="text-emerald-600 hover:text-emerald-700 font-medium"
        >
          Scan another app
        </a>
        <a
          href="/history"
          className="text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 text-sm"
        >
          View history
        </a>
      </div>
    </div>
  );
}
