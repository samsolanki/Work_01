import type { Finding } from "@/lib/scanner/types";
import { CopyButton } from "./CopyButton";

const SEVERITY_STYLES = {
  critical: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-800",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border-orange-200 dark:border-orange-800",
  medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800",
  low: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-800",
};

interface FindingCardProps {
  finding: Finding;
  index?: number;
  isNew?: boolean;
}

export function FindingCard({ finding, index, isNew }: FindingCardProps) {
  const fixPrompt = `Fix this security issue in my app:\n\n**${finding.title}** (${finding.severity})\n\n${finding.description}\n\nFix: ${finding.fix}`;

  return (
    <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 bg-white dark:bg-zinc-900">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3">
          {index !== undefined && (
            <span className="text-zinc-400 text-sm font-mono mt-0.5">
              #{index + 1}
            </span>
          )}
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {finding.title}
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`text-xs font-medium uppercase px-2 py-1 rounded-md border ${SEVERITY_STYLES[finding.severity]}`}
          >
            {finding.severity}
          </span>
          {isNew && (
            <span className="text-xs font-medium px-2 py-1 rounded-md bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
              new
            </span>
          )}
        </div>
      </div>

      <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-1">
        {finding.category}
      </p>
      <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed mb-4">
        {finding.description}
      </p>

      {finding.evidence && (
        <div className="mb-4">
          <p className="text-xs font-medium text-zinc-500 mb-1">Evidence</p>
          <code className="block text-xs bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 font-mono text-zinc-600 dark:text-zinc-400 break-all">
            {finding.evidence}
          </code>
        </div>
      )}

      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            Fix — paste into your AI coding tool
          </p>
          <CopyButton text={fixPrompt} label="Copy fix" />
        </div>
        <p className="text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
          {finding.fix}
        </p>
      </div>
    </div>
  );
}
