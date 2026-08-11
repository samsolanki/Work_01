export type Severity = "critical" | "high" | "medium" | "low";
export type ScanMode = "playwright" | "fetch";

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
  scanMode?: ScanMode;
}

export interface ScanComparison {
  scoreDelta: number;
  gradeBefore: string;
  gradeAfter: string;
  fixed: Finding[];
  newFindings: Finding[];
  unchangedCount: number;
}

export interface PageContext {
  url: string;
  html: string;
  headers: Headers;
  scriptUrls: string[];
  scriptContents: string[];
  storageData: string;
  scanMode: ScanMode;
}

export interface ScanProgress {
  status: "pending" | "running" | "completed" | "failed";
  progress: number;
  message?: string;
  result?: ScanResult;
  error?: string;
}
