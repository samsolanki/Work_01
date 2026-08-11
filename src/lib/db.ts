import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { ScanResult } from "./scanner/types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "vibescan.db");

let db: Database.Database | null = null;

function migrate(db: Database.Database) {
  const columns = db
    .prepare("PRAGMA table_info(scans)")
    .all() as { name: string }[];

  if (!columns.some((c) => c.name === "parent_scan_id")) {
    db.exec(`ALTER TABLE scans ADD COLUMN parent_scan_id TEXT`);
  }
}

function getDb(): Database.Database {
  if (db) return db;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      progress INTEGER NOT NULL DEFAULT 0,
      message TEXT,
      result TEXT,
      error TEXT,
      parent_scan_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  migrate(db);

  return db;
}

export interface ScanRecord {
  id: string;
  url: string;
  status: "pending" | "running" | "completed" | "failed";
  progress: number;
  message?: string;
  result?: ScanResult;
  error?: string;
  parent_scan_id?: string;
  created_at: string;
}

function rowToRecord(row: Record<string, unknown>): ScanRecord {
  return {
    id: row.id as string,
    url: row.url as string,
    status: row.status as ScanRecord["status"],
    progress: row.progress as number,
    message: row.message as string | undefined,
    result: row.result ? JSON.parse(row.result as string) : undefined,
    error: row.error as string | undefined,
    parent_scan_id: row.parent_scan_id as string | undefined,
    created_at: row.created_at as string,
  };
}

export function createScan(
  id: string,
  url: string,
  parentScanId?: string
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO scans (id, url, status, progress, parent_scan_id) VALUES (?, ?, 'pending', 0, ?)"
  ).run(id, url, parentScanId ?? null);
}

export function updateScanProgress(
  id: string,
  progress: number,
  message?: string
): void {
  const db = getDb();
  db.prepare(
    "UPDATE scans SET status = 'running', progress = ?, message = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(progress, message ?? null, id);
}

export function completeScan(id: string, result: ScanResult): void {
  const db = getDb();
  db.prepare(
    "UPDATE scans SET status = 'completed', progress = 100, result = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(JSON.stringify(result), id);
}

export function failScan(id: string, error: string): void {
  const db = getDb();
  db.prepare(
    "UPDATE scans SET status = 'failed', error = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(error, id);
}

export function getScan(id: string): ScanRecord | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM scans WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (!row) return null;
  return rowToRecord(row);
}

export function getRecentScans(limit = 10): ScanRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM scans ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Record<string, unknown>[];

  return rows.map(rowToRecord);
}

export function getScansForUrl(url: string, limit = 10): ScanRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM scans WHERE url = ? AND status = 'completed' ORDER BY created_at DESC LIMIT ?"
    )
    .all(url, limit) as Record<string, unknown>[];

  return rows.map(rowToRecord);
}
