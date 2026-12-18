#!/usr/bin/env node
/**
 * npm run db:migrate — apply the database changes in db/ that have not run
 * yet (security brief, 18 Dec 2026).
 *
 * !! ONLY FROM 021 ON. db/001 to db/020 were run by hand on the dev and live
 * database before migrations were recorded, and several of them rewrite
 * content (013 to 017, 020): running them again would undo later edits. So
 * those are taken as already applied, and this command runs db/021 and later
 * when schema_migrations has no row for them. Every file from 021 on is safe
 * to run twice anyway. A fresh database is set up with npm run db:setup.
 *
 * DATABASE_URL from the environment or .env.local; never printed.
 */
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { ROOT, c, databaseUrl, lit, sql } from './lib/admin-cli.mjs'

const FIRST = 21
const url = databaseUrl()
sql(url, 'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());')
const applied = new Set(sql(url, 'SELECT name FROM schema_migrations;').split('\n').filter(Boolean))
const files = readdirSync(path.join(ROOT, 'db')).filter((f) => /^\d+_.*\.sql$/.test(f) && Number(f.slice(0, 3)) >= FIRST).sort()

let ran = 0
for (const f of files) {
  if (applied.has(f)) { console.log(`  ${c.dim('·')} ${f} ${c.dim('(already applied)')}`); continue }
  sql(url, '', { file: path.join(ROOT, 'db', f) })
  sql(url, `INSERT INTO schema_migrations (name) VALUES (${lit(f)}) ON CONFLICT DO NOTHING;`)
  console.log(`  ${c.ok('✓')} Applied ${c.b(f)}`)
  ran++
}
console.log(ran ? `\n  ${ran} change(s) applied.\n` : `\n  ${c.ok('✓')} Database already up to date.\n`)
