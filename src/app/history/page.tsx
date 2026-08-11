import Link from "next/link";
import { getRecentScans } from "@/lib/db";

function gradeColor(grade: string | undefined) {
  if (!grade) return "text-zinc-400";
  if (grade === "A" || grade === "B") return "text-emerald-500";
  if (grade === "C") return "text-yellow-500";
  return "text-red-500";
}

function statusBadge(status: string) {
  const styles: Record<string, string> = {
    completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
    running: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    pending: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
    failed: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  };
  return styles[status] ?? styles.pending;
}

export default function HistoryPage() {
  const scans = getRecentScans(50);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Scan history</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Recent scans from this browser session
          </p>
        </div>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
        >
          New scan
        </Link>
      </div>

      {scans.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
          <p className="text-zinc-500 mb-4">No scans yet</p>
          <Link
            href="/"
            className="text-emerald-600 hover:text-emerald-700 font-medium text-sm"
          >
            Run your first scan →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {scans.map((scan) => (
            <Link
              key={scan.id}
              href={`/scan/${scan.id}`}
              className="block border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors bg-white dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{scan.url}</p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {new Date(scan.created_at + "Z").toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {scan.result && (
                    <div className="text-right">
                      <p
                        className={`text-lg font-bold ${gradeColor(scan.result.grade)}`}
                      >
                        {scan.result.score}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {scan.result.findings.length} findings
                      </p>
                    </div>
                  )}
                  <span
                    className={`text-xs px-2 py-1 rounded-md font-medium ${statusBadge(scan.status)}`}
                  >
                    {scan.status}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
