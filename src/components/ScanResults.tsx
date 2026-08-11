"use client";

import { useEffect, useState, useCallback } from "react";
import { ScoreGauge } from "./ScoreGauge";
import { FindingCard } from "./FindingCard";
import type { Finding } from "@/lib/scanner/types";

interface ScanData {
  id: string;
  url: string;
  status: string;
  progress: number;
  message?: string;
  error?: string;
  result?: {
    url: string;
    score: number;
    grade: string;
    scannedAt: string;
    durationMs: number;
    checksRun: number;
    severityCounts?: Record<string, number>;
    totalFindings?: number;
    findings?: Finding[];
    preview?: Finding[];
    locked?: boolean;
  };
}

interface ScanResultsProps {
  scanId: string;
}

export function ScanResults({ scanId }: ScanResultsProps) {
  const [data, setData] = useState<ScanData | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const fetchScan = useCallback(async () => {
    const params = unlocked ? "?unlocked=true" : "";
    const res = await fetch(`/api/scan/${scanId}${params}`);
    if (res.ok) setData(await res.json());
  }, [scanId, unlocked]);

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
  const findings = result.findings ?? result.preview ?? [];
  const isLocked = result.locked && !unlocked;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Score header */}
      <div className="text-center mb-10">
        <ScoreGauge score={result.score} grade={result.grade} />
        <p className="mt-4 text-zinc-500 text-sm break-all">{result.url}</p>
        <p className="text-zinc-400 text-xs mt-1">
          {result.checksRun} checks in {(result.durationMs / 1000).toFixed(1)}s
        </p>
      </div>

      {/* Severity breakdown */}
      <div className="grid grid-cols-4 gap-3 mb-10">
        {(["critical", "high", "medium", "low"] as const).map((sev) => (
          <div
            key={sev}
            className="text-center p-3 rounded-lg border border-zinc-200 dark:border-zinc-800"
          >
            <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              {counts[sev] ?? 0}
            </p>
            <p className="text-xs text-zinc-500 capitalize">{sev}</p>
          </div>
        ))}
      </div>

      {/* Findings */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">
          {isLocked
            ? `${result.totalFindings} findings detected`
            : "All findings"}
        </h2>

        {findings.map((finding, i) => (
          <FindingCard key={finding.id} finding={finding} index={i} />
        ))}

        {isLocked && (
          <div className="relative">
            <div className="space-y-4 blur-sm pointer-events-none select-none opacity-60">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 h-32 bg-zinc-50 dark:bg-zinc-900"
                />
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-8 shadow-xl text-center max-w-sm">
                <p className="font-semibold text-lg mb-2">
                  Unlock full report
                </p>
                <p className="text-sm text-zinc-500 mb-5">
                  Get all {result.totalFindings} findings with copy-paste fixes
                  for your AI coding tool
                </p>
                <button
                  onClick={() => setUnlocked(true)}
                  className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors mb-2"
                >
                  Unlock free (demo)
                </button>
                <a
                  href="/pricing"
                  className="block text-sm text-emerald-600 hover:text-emerald-700"
                >
                  View pricing →
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-10 text-center">
        <a
          href="/"
          className="text-emerald-600 hover:text-emerald-700 font-medium"
        >
          Scan another app
        </a>
      </div>
    </div>
  );
}
