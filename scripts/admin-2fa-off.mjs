#!/usr/bin/env node
/**
 * Turn off 2-step sign-in for someone who lost their phone (security brief,
 * 18 Dec 2026):  npm run admin:2fa-off -- <username or email>
 * They sign in with the password alone and can turn it on again under
 * My account. Their sessions are signed out.
 */
import { c, databaseUrl, findAccount, logSql, sql } from './lib/admin-cli.mjs'

const url = databaseUrl()
const login = String(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '').trim()
const who = findAccount(url, login)
sql(url, `
BEGIN;
UPDATE users SET totp_enabled = false, totp_secret = NULL, totp_pending = NULL, backup_codes = '{}', totp_last_step = 0
 WHERE id = ${who.id};
DELETE FROM sessions WHERE user_id = ${who.id};
${logSql('2-step sign-in turned off', `${who.name} (${who.email})`, { by: 'server command' })}
COMMIT;`)
console.log(`\n  ${c.ok('✓')} 2-step sign-in is off for ${c.b(who.email)}. They sign in with their password and can turn it on again under My account.\n`)
