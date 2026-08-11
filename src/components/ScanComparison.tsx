"use client";

import type { Finding, ScanComparison } from "@/lib/scanner/types";

interface ScanComparisonViewProps {
  comparison: ScanComparison;
  parentScannedAt: string;
}

export function ScanComparisonView({
  comparison,
  parentScannedAt,
}: ScanComparisonViewProps) {
  const { scoreDelta, gradeBefore, gradeAfter, fixed, newFindings, unchangedCount } =
    comparison;

  const deltaColor =
    scoreDelta > 0
      ? "text-emerald-600"
      : scoreDelta < 0
        ? "text-red-600"
        : "text-zinc-500";
  const deltaSign = scoreDelta > 0 ? "+" : "";

  return (
    <div className="mb-10 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden">
      <div className="bg-zinc-50 dark:bg-zinc-900 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <h2 className="font-semibold text-lg">Before / After Comparison</h2>
        <p className="text-xs text-zinc-500 mt-1">
          Compared to scan from{" "}
          {new Date(parentScannedAt).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-3 divide-x divide-zinc-200 dark:divide-zinc-800">
        <div className="p-5 text-center">
          <p className="text-xs text-zinc-500 mb-1">Score change</p>
          <p className={`text-3xl font-bold ${deltaColor}`}>
            {deltaSign}{scoreDelta}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            {gradeBefore} → {gradeAfter}
          </p>
        </div>
        <div className="p-5 text-center">
          <p className="text-xs text-zinc-500 mb-1">Fixed</p>
          <p className="text-3xl font-bold text-emerald-600">{fixed.length}</p>
          <p className="text-xs text-zinc-400 mt-1">issues resolved</p>
        </div>
        <div className="p-5 text-center">
          <p className="text-xs text-zinc-500 mb-1">New issues</p>
          <p className="text-3xl font-bold text-orange-600">
            {newFindings.length}
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            {unchangedCount} unchanged
          </p>
        </div>
      </div>

      {fixed.length > 0 && (
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
            Fixed since last scan
          </h3>
          <ul className="space-y-2">
            {fixed.map((f: Finding) => (
              <li
                key={f.id}
                className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400"
              >
                <span className="text-emerald-500 shrink-0">✓</span>
                <span className="line-through opacity-70">{f.title}</span>
                <span className="text-xs uppercase text-zinc-400 shrink-0">
                  {f.severity}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {newFindings.length > 0 && (
        <div className="px-5 py-4 border-t border-zinc-200 dark:border-zinc-800">
          <h3 className="text-sm font-semibold text-orange-700 dark:text-orange-400 mb-3">
            New since last scan
          </h3>
          <ul className="space-y-2">
            {newFindings.map((f: Finding) => (
              <li
                key={f.id}
                className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300"
              >
                <span className="text-orange-500 shrink-0">+</span>
                <span>{f.title}</span>
                <span className="text-xs uppercase text-zinc-400 shrink-0">
                  {f.severity}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {fixed.length === 0 && newFindings.length === 0 && (
        <div className="px-5 py-6 text-center text-sm text-zinc-500">
          No changes detected — same findings as previous scan
        </div>
      )}
    </div>
  );
}
