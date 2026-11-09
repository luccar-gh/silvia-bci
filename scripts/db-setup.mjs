// Creates the early-access table in the Neon database connected to this project.
// Run: npm run db:setup   (reads DATABASE_URL from .env.local; safe to run again)
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing. Run `vercel env pull .env.local --yes` first.");
  process.exit(1);
}

const sql = neon(url);
await sql`
  create table if not exists early_access (
    id bigserial primary key,
    email text not null unique,
    role text not null default '',
    idea text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )
`;
const [{ count }] = await sql`select count(*)::int as count from early_access`;
console.log(`early_access ready · ${count} signup(s)`);
