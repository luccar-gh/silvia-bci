import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let sql: NeonQueryFunction<false, false> | null = null;

/**
 * Neon (Vercel Marketplace) client, created on first use so `next build`
 * never needs DATABASE_URL. Returns null when the store isn't connected.
 */
export function getSql() {
  if (sql) return sql;
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  sql = neon(url);
  return sql;
}
