#!/usr/bin/env node
/**
 * Unlock an admin account from the server (security brief, 18 Dec 2026):
 *   npm run admin:unlock -- <username or email>
 * Puts it back at the bottom of the lock ladder and clears the per-IP waits.
 */
import { c, databaseUrl, findAccount, logSql, sql } from './lib/admin-cli.mjs'

const url = databaseUrl()
const login = String(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '').trim()
const who = findAccount(url, login)
sql(url, `
BEGIN;
UPDATE users SET lock_stage = 0, lock_fails = 0, locked_until = NULL WHERE id = ${who.id};
DO $$ BEGIN IF to_regclass('public.login_throttle') IS NOT NULL THEN DELETE FROM login_throttle; END IF; END $$;
${logSql('Account unlocked', `${who.name} (${who.email})`, null)}
COMMIT;`)
console.log(`\n  ${c.ok('✓')} ${c.b(who.email)} is unlocked. Waits for wrong tries from any IP are cleared too.\n`)
