import type { Finding } from "../types";

interface SupabaseConfig {
  url: string;
  anonKey?: string;
}

function extractSupabaseConfig(content: string): SupabaseConfig | null {
  const urlMatch = content.match(
    /https:\/\/[a-z0-9]+\.supabase\.co/gi
  );
  if (!urlMatch) return null;

  const url = urlMatch[0];
  const keyMatch = content.match(
    /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g
  );

  return { url, anonKey: keyMatch?.[0] };
}

export async function checkSupabaseExposure(
  html: string,
  scriptContents: string[]
): Promise<Finding[]> {
  const findings: Finding[] = [];
  const allContent = [html, ...scriptContents].join("\n");
  const config = extractSupabaseConfig(allContent);

  if (!config) return findings;

  findings.push({
    id: "supabase-detected",
    title: "Supabase backend detected",
    severity: "low",
    category: "Database",
    description:
      "Your app uses Supabase. This is common in vibe-coded apps — verify Row Level Security (RLS) is enabled on all tables.",
    evidence: config.url,
    fix: "In Supabase Dashboard → Authentication → Policies, enable RLS on every table and add policies that restrict access to authenticated users only.",
    references: ["https://supabase.com/docs/guides/auth/row-level-security"],
  });

  if (!config.anonKey) return findings;

  // Probe REST API without auth
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(`${config.url}/rest/v1/`, {
      signal: controller.signal,
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
      },
    });
    clearTimeout(timeout);

    if (res.ok || res.status === 200) {
      findings.push({
        id: "supabase-rest-open",
        title: "Supabase REST API responds to anonymous requests",
        severity: "high",
        category: "Database",
        description:
          "The Supabase REST endpoint accepted an anonymous request. If RLS is misconfigured, all data may be readable.",
        evidence: `GET ${config.url}/rest/v1/ returned ${res.status}`,
        fix: "Enable RLS on all tables. Test with: SELECT * FROM your_table as anon role — it should return zero rows unless policy allows.",
        references: ["https://supabase.com/docs/guides/auth/row-level-security"],
      });
    }

    // Try common table names
    const commonTables = ["users", "profiles", "posts", "messages", "orders", "products"];
    for (const table of commonTables) {
      try {
        const tableRes = await fetch(
          `${config.url}/rest/v1/${table}?select=*&limit=1`,
          {
            headers: {
              apikey: config.anonKey,
              Authorization: `Bearer ${config.anonKey}`,
            },
            signal: AbortSignal.timeout(5000),
          }
        );

        if (tableRes.ok) {
          const data = await tableRes.text();
          if (data && data !== "[]" && !data.includes("PGRST")) {
            findings.push({
              id: `supabase-table-${table}`,
              title: `Supabase table "${table}" may be publicly readable`,
              severity: "critical",
              category: "Database",
              description: `Anonymous requests to the "${table}" table returned data. This is a common RLS misconfiguration in AI-generated apps.`,
              evidence: `Response preview: ${data.slice(0, 100)}...`,
              fix: `ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY; then create policies restricting SELECT to authenticated users who own the row.`,
              references: [
                "https://supabase.com/docs/guides/auth/row-level-security",
              ],
            });
          }
        }
      } catch {
        // table doesn't exist or blocked
      }
    }
  } catch {
    // API not reachable
  }

  return findings;
}
