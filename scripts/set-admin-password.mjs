#!/usr/bin/env node
/**
 * Set a strong password on one admin account, on the server (security
 * review, 17 Dec 2026).
 *
 *   npm run user:password -- admin
 *   npm run user:password -- someone@recycletechnologies.com
 *   npm run user:password -- admin --only-this-user
 *
 * It asks for the new password twice and shows nothing as you type. The
 * password must be at least 20 characters with capitals, small letters,
 * numbers and symbols (no spaces, quotes or backslashes). It is hashed the
 * same way the site checks it (scrypt, src/lib/auth.ts hashPassword: memory
 * hard, a random salt per password), then:
 *   - every admin session is signed out (everyone signs in again), or with
 *     --only-this-user just this account's;
 *   - every sign-in lockout is cleared (db/021 login_throttle).
 *
 * The password never goes on the command line, into the shell history or
 * into a file. DATABASE_URL comes from .env.local like the other scripts,
 * and is never printed.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomBytes, scryptSync } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const argv = process.argv.slice(2)
const login = String(argv.find((a) => !a.startsWith('--')) ?? '').trim().toLowerCase()
const onlyThisUser = argv.includes('--only-this-user')

const c = {
  b: (s) => `\x1b[1m${s}\x1b[0m`, ok: (s) => `\x1b[32m${s}\x1b[0m`, bad: (s) => `\x1b[31m${s}\x1b[0m`, dim: (s) => `\x1b[2m${s}\x1b[0m`,
}
const die = (m) => { console.error(`\n  ${c.bad(m)}\n`); process.exit(1) }

if (!login) die('Which account? e.g.  npm run user:password -- admin')

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  const file = path.join(ROOT, '.env.local')
  if (!existsSync(file)) die('No .env.local in this folder. Run this from the site folder on the server.')
  const m = /^DATABASE_URL\s*=\s*(.+)$/m.exec(readFileSync(file, 'utf8'))
  if (!m) die('DATABASE_URL is not in .env.local.')
  return m[1].trim().replace(/^["']|["']$/g, '')
}

const PSQL = process.env.PSQL || 'psql'
function sql(url, text) {
  const tmp = path.join(os.tmpdir(), `rti-pw-${process.pid}-${randomBytes(4).toString('hex')}.sql`)
  try {
    writeFileSync(tmp, text, { encoding: 'utf8', mode: 0o600 })
    return execFileSync(PSQL, [url, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A', '-f', tmp],
      { encoding: 'utf8', env: { ...process.env, PGCLIENTENCODING: 'UTF8' } }).trim()
  } catch (err) {
    die((err.stderr || err.message || '').toString().trim() || 'psql failed.')
  } finally {
    try { unlinkSync(tmp) } catch { /* gone */ }
  }
}

/** Reads a line without showing it. Typed (a terminal) or piped, one line per call. */
let rest = ''
function askHidden(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin
    process.stdout.write(question)
    const tty = !!stdin.isTTY
    let s = ''
    const finish = () => {
      stdin.off('data', on)
      if (tty) stdin.setRawMode(false)
      stdin.pause()
      process.stdout.write('\n')
      resolve(s)
    }
    const feed = (chunk) => {
      for (let i = 0; i < chunk.length; i++) {
        const ch = chunk[i]
        if (ch === '\r' || ch === '\n') {
          rest = chunk.slice(i + 1).replace(/^\n/, '')
          return true
        }
        if (ch === '\u0003') { process.stdout.write('\n'); process.exit(130) }
        if (ch === '\u007f' || ch === '\b') { s = s.slice(0, -1); continue }
        s += ch
      }
      rest = ''
      return false
    }
    const on = (chunk) => { if (feed(chunk)) finish() }
    if (rest && feed(rest)) { process.stdout.write('\n'); return resolve(s) }
    if (tty) stdin.setRawMode(true)
    stdin.setEncoding('utf8')
    stdin.on('data', on)
    stdin.resume()
  })
}

function weakness(pw) {
  if (pw.length < 20) return 'It needs at least 20 characters.'
  if (!/[A-Z]/.test(pw)) return 'It needs a capital letter.'
  if (!/[a-z]/.test(pw)) return 'It needs a small letter.'
  if (!/[0-9]/.test(pw)) return 'It needs a number.'
  if (!/[^A-Za-z0-9]/.test(pw)) return 'It needs a symbol, e.g. ! @ # % & * - _ + = ? .'
  if (/[\s'"`\\]/.test(pw)) return 'No spaces, quotes or backslashes, please.'
  return null
}

const lit = (s) => `'${String(s).replace(/'/g, "''")}'`
const url = databaseUrl()

const user = sql(url, `SELECT id || '|' || role || '|' || CASE WHEN active THEN 'on' ELSE 'off' END FROM users WHERE lower(email) = ${lit(login)}`)
if (!user) die(`There is no account "${login}". Check the spelling (People & access in the admin lists them).`)
const [id, role, active] = user.split('|')

console.log(`\n  Account ${c.b(login)} (${role}${active === 'on' ? '' : ', switched off: turn it on under People & access'})`)
const pw = await askHidden('  New password: ')
const why = weakness(pw)
if (why) die(`Not changed. ${why}`)
const again = await askHidden('  Same password again: ')
if (again !== pw) die('Not changed. The two passwords are different.')

// Must match hashPassword() in src/lib/auth.ts exactly, parameters included.
const N = 16384, r = 8, p = 1, keylen = 64
const salt = randomBytes(16)
const hash = scryptSync(pw, salt, keylen, { N, r, p, maxmem: 64 * 1024 * 1024 })
const stored = `scrypt$${N}$${r}$${p}$${salt.toString('hex')}$${hash.toString('hex')}`

const out = sql(url, `
BEGIN;
UPDATE users SET password_hash = ${lit(stored)} WHERE id = ${Number(id)};
WITH gone AS (DELETE FROM sessions ${onlyThisUser ? `WHERE user_id = ${Number(id)}` : ''} RETURNING 1)
SELECT 'sessions:' || count(*) FROM gone;
DO $$ BEGIN
  IF to_regclass('public.login_throttle') IS NOT NULL THEN DELETE FROM login_throttle; END IF;
END $$;
COMMIT;`)
const sessions = /sessions:(\d+)/.exec(out)?.[1] ?? '0'

console.log(`
  ${c.ok('✓')} Password changed for ${c.b(login)}.
  ${c.ok('✓')} ${sessions} session(s) signed out${onlyThisUser ? ' for this account' : ' (everyone signs in again)'}.
  ${c.ok('✓')} Sign-in lockouts cleared.
  ${c.dim('Restart the site once (pm2) so any lockout counted in memory is cleared too.')}
`)
