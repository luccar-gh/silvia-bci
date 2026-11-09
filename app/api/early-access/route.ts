import { z } from "zod";
import { getSql } from "@/lib/db";

const Body = z.object({
  email: z.email().max(254),
  role: z.string().max(40).optional().default(""),
  idea: z.string().max(500).optional().default(""),
  company: z.string().optional().default(""), // honeypot
});

// Best-effort, per-instance rate limit (a burst guard, not a security boundary).
const hits = new Map<string, { n: number; at: number }>();
const WINDOW = 60_000;
const MAX = 5;

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.at >= WINDOW) hits.delete(k);
  const h = hits.get(ip);
  if (h && now - h.at < WINDOW && h.n >= MAX) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  hits.set(ip, h && now - h.at < WINDOW ? { n: h.n + 1, at: h.at } : { n: 1, at: now });

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const parsed = Body.safeParse(json);
  if (!parsed.success) {
    return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  }
  const { email, role, idea, company } = parsed.data;
  if (company) {
    // bots fill the hidden field; pretend success
    return Response.json({ ok: true });
  }

  const sql = getSql();
  if (!sql) {
    return Response.json({ ok: false, error: "storage_not_configured" }, { status: 503 });
  }

  try {
    // One row per email; a repeat signup keeps the first date and fills in anything new.
    await sql`
      insert into early_access (email, role, idea)
      values (${email.trim().toLowerCase()}, ${role.trim()}, ${idea.trim()})
      on conflict (email) do update set
        role = coalesce(nullif(excluded.role, ''), early_access.role),
        idea = coalesce(nullif(excluded.idea, ''), early_access.idea),
        updated_at = now()
    `;
  } catch (error) {
    console.error("[early-access] insert failed", error);
    return Response.json({ ok: false, error: "storage_failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
