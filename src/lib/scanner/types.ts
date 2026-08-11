export type Severity = "critical" | "high" | "medium" | "low";

export interface Finding {
  id: string;
  title: string;
  severity: Severity;
  category: string;
  description: string;
  evidence?: string;
  fix: string;
  references?: string[];
}

export interface ScanResult {
  url: string;
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  findings: Finding[];
  scannedAt: string;
  durationMs: number;
  checksRun: number;
}

export interface ScanProgress {
  status: "pending" | "running" | "completed" | "failed";
  progress: number;
  message?: string;
  result?: ScanResult;
  error?: string;
}
