import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import pg from "pg";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const dbUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL / DIRECT_URL not set.");
    process.exit(1);
  }
  const expected = process.env.EXPECTED_NONPROD_DATABASE;
  const appEnv = process.env.APP_ENV || "development";
  if (appEnv === "production") {
    console.error("REFUSED: verify-db non-prod guard refuses APP_ENV=production.");
    process.exit(1);
  }

  const parsed = new URL(dbUrl);
  const dbName = parsed.pathname.replace(/^\//, "");
  if (expected && dbName !== expected) {
    console.error(`REFUSED: connected database '${dbName}' does not match EXPECTED_NONPROD_DATABASE='${expected}'.`);
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: dbUrl });
  const t0 = Date.now();
  await client.connect();
  try {
    const res = await client.query<{ db: string; version: string; now: string }>(
      "SELECT current_database() AS db, version() AS version, now()::text AS now",
    );
    const row = res.rows[0];
    const extRes = await client.query<{ extname: string }>(
      "SELECT extname FROM pg_extension WHERE extname IN ('pg_trgm', 'pgcrypto')",
    );
    console.log(
      JSON.stringify(
        {
          ok: true,
          latencyMs: Date.now() - t0,
          host: parsed.hostname,
          database: row?.db,
          pgVersion: row?.version?.split(" ").slice(0, 2).join(" "),
          extensions: extRes.rows.map((r) => r.extname),
        },
        null,
        2,
      ),
    );
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("DB VERIFY FAILED:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
