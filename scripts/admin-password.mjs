#!/usr/bin/env node
/**
 * Admin passwords from the server (security brief, 18 Dec 2026).
 *
 *   npm run admin:password -- --list           every account: role, switched
 *                                              on, temporary, locked, 2-step.
 *                                              Never a password.
 *   npm run admin:password -- admin            set a new password for "admin"
 *   npm run admin:password -- admin --temporary   ...that must be changed at
 *                                              the next sign-in
 *
 * It asks twice and shows nothing as you type (paste with a right-click in
 * Windows cmd). The password must pass THE rule, src/lib/password-rule.ts
 * (imported from here, so the screens and this command can never differ).
 * Stored as argon2id, like the site. Then that account is signed out
 * everywhere, unlocked, and a line goes in the activity log.
 */
import { hash } from '@node-rs/argon2'
import { passwordProblem } from '../src/lib/password-rule.ts'
import { askHidden, c, databaseUrl, die, findAccount, lit, logSql, sql } from './lib/admin-cli.mjs'

const argv = process.argv.slice(2)
const url = databaseUrl()

if (argv.includes('--list')) {
  const rows = sql(url, `
    SELECT email, name, role,
           CASE WHEN active THEN 'yes' ELSE 'no' END,
           CASE WHEN must_change_password THEN 'yes' ELSE '' END,
           CASE WHEN locked_until = 'infinity' THEN 'until unlocked'
                WHEN locked_until > now() THEN ceil(extract(epoch FROM locked_until - now()) / 60)::int || ' min'
                ELSE '' END,
           CASE WHEN totp_enabled THEN 'on' ELSE '' END
      FROM users WHERE password_hash <> '' ORDER BY active DESC, role, email`)
  const head = ['Sign-in', 'Name', 'Role', 'On', 'Temporary', 'Locked', '2-step']
  const lines = rows ? rows.split('\n').map((l) => l.split('|')) : []
  const w = head.map((h, i) => Math.max(h.length, ...lines.map((l) => (l[i] ?? '').length)))
  const fmt = (cols) => '  ' + cols.map((s, i) => String(s ?? '').padEnd(w[i])).join('  ')
  console.log('\n' + c.b(fmt(head)))
  for (const l of lines) console.log(fmt(l))
  console.log(`\n  ${lines.length} account(s). Passwords are never shown.\n`)
  process.exit(0)
}

const login = String(argv.find((a) => !a.startsWith('--')) ?? '').trim().toLowerCase()
const temporary = argv.includes('--temporary')
const who = findAccount(url, login)

console.log(`\n  Account ${c.b(who.email)} · ${who.name} · ${who.role}${who.active ? '' : c.warn(' · switched off: turn it on under People & access')}`)
console.log(c.dim('  At least 10 characters, a letter, a number and a symbol; no spaces; not the name or username; no common words.'))
const pw = await askHidden('  New password: ')
const why = passwordProblem(pw, { name: who.name, login: who.email, email: who.email })
if (why) die(`Not changed. ${why}`)
const again = await askHidden('  Same password again: ')
if (again !== pw) die('Not changed. The two passwords are different.')

const stored = await hash(pw)
const out = sql(url, `
BEGIN;
UPDATE users SET password_hash = ${lit(stored)}, must_change_password = ${temporary ? 'true' : 'false'},
       password_changed_at = now(), lock_stage = 0, lock_fails = 0, locked_until = NULL
 WHERE id = ${who.id};
WITH gone AS (DELETE FROM sessions WHERE user_id = ${who.id} RETURNING 1)
SELECT 'sessions:' || count(*) FROM gone;
${logSql(temporary ? 'Temporary password set' : 'Password changed', `${who.name} (${who.email})`, null)}
COMMIT;`)
const sessions = /sessions:(\d+)/.exec(out)?.[1] ?? '0'

console.log(`
  ${c.ok('✓')} Password ${temporary ? 'set (temporary: it must be changed at the next sign-in)' : 'changed'} for ${c.b(who.email)}.
  ${c.ok('✓')} ${sessions} session(s) of this account signed out.
  ${c.ok('✓')} Account unlocked. A line is in Admin -> Activity log.
`)
