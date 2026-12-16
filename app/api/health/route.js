import { NextResponse } from "next/server";
import { ensureSchema, getSql, hasDatabase } from "@/lib/db";

export async function GET() {
  let dbConnected = false;
  let dbError = null;
  let tablesCount = 0;

  if (hasDatabase()) {
    try {
      await ensureSchema();
      const sql = getSql();
      const ping = await sql`SELECT 1 AS ok`;
      const tables = await sql`
        SELECT count(*)::int AS count
        FROM information_schema.tables
        WHERE table_schema = 'public'
      `;
      dbConnected = ping?.[0]?.ok === 1;
      tablesCount = tables?.[0]?.count ?? 0;
    } catch (err) {
      dbError = err.message;
    }
  }

  return NextResponse.json({
    ok: hasDatabase() ? dbConnected : true,
    database: hasDatabase() ? (dbConnected ? "neon-postgres" : "neon-error") : "in-memory-fallback",
    dbConnected,
    tablesCount,
    dbError,
    voice: process.env.GEMINI_API_KEY ? "gemini-live" : "browser-vad-fallback",
    voiceFallback: process.env.OPENROUTER_VOICE_API_KEY
      ? "dedicated-openrouter-key"
      : process.env.OPENROUTER_API_KEY
      ? "shared-openrouter-key"
      : "rule-based-fallback",
    ai: process.env.OPENROUTER_API_KEY
      ? `openrouter (${process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-super-vl:free"})`
      : process.env.GEMINI_API_KEY
      ? "gemini"
      : "rubric-fallback",
  });
}
