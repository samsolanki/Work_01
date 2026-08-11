import { scanContentForSecrets } from "./secrets";
import type { Finding } from "../types";

export function checkStorageSecrets(storageData: string): Finding[] {
  if (!storageData || storageData === "{}") return [];

  const findings = scanContentForSecrets(storageData, "browser-storage");

  return findings.map((f) => ({
    ...f,
    id: f.id.replace("secret-", "storage-"),
    title: f.title.replace("browser-storage", "browser storage"),
    description: f.description.replace(
      "publicly accessible JavaScript",
      "browser localStorage/sessionStorage"
    ),
    fix:
      f.fix +
      " Clear sensitive data from client storage and use HttpOnly cookies for session tokens.",
  }));
}
