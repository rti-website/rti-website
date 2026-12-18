/**
 * Shared by the server commands for admin accounts (security brief, 18 Dec
 * 2026): npm run admin:password, admin:unlock, admin:2fa-off, db:migrate.
 *
 * DATABASE_URL comes from the environment or .env.local and is NEVER printed.
 * SQL goes to psql through a private temporary file (mode 600, deleted at
 * once), so nothing secret lands on a command line or in shell history.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import os from 'node:os'
import path from 'node:path'

export const ROOT = path.resolve(import.meta.dirname, '..', '..')

export const c = {
  b: (s) => `\x1b[1m${s}\x1b[0m`, ok: (s) => `\x1b[32m${s}\x1b[0m`, bad: (s) => `\x1b[31m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`, warn: (s) => `\x1b[33m${s}\x1b[0m`,
}
export const die = (m) => { console.error(`\n  ${c.bad(m)}\n`); process.exit(1) }

export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL
  for (const f of ['.env.local', '.env']) {
    const file = path.join(ROOT, f)
    if (!existsSync(file)) continue
    const m = /^DATABASE_URL\s*=\s*(.+)$/m.exec(readFileSync(file, 'utf8'))
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  }
  die('DATABASE_URL is not in .env.local. Run this from the site folder on the server.')
}

const PSQL = process.env.PSQL || 'psql'

/** Runs SQL, returns psql's unaligned output (rows on lines, columns split by |). */
export function sql(url, text, { file } = {}) {
  const tmp = path.join(os.tmpdir(), `rti-admin-${process.pid}-${randomBytes(4).toString('hex')}.sql`)
  try {
    if (!file) writeFileSync(tmp, text, { encoding: 'utf8', mode: 0o600 })
    return execFileSync(PSQL, [url, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A', '-f', file ?? tmp],
      { encoding: 'utf8', env: { ...process.env, PGCLIENTENCODING: 'UTF8' }, stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  } catch (err) {
    die((err.stderr || err.message || '').toString().trim() || 'psql failed.')
  } finally {
    if (!file) try { unlinkSync(tmp) } catch { /* gone */ }
  }
}

export const lit = (s) => `'${String(s).replace(/'/g, "''")}'`

/** An activity log line for a server command (Admin -> Activity log -> Security). */
export function logSql(action, target, details) {
  const who = `server command (${os.userInfo().username})`
  return `DO $$ BEGIN
  IF to_regclass('public.activity_log') IS NOT NULL THEN
    INSERT INTO activity_log (kind, action, user_name, target, details, browser)
    VALUES ('security', ${lit(action)}, ${lit(who)}, ${lit(target)}, ${details ? `${lit(JSON.stringify(details))}::jsonb` : 'NULL'}, 'Server command');
  END IF;
END $$;`
}

/** The account named on the command line, or the command stops. */
export function findAccount(url, login) {
  if (!login) die('Which account? Give the username or email, e.g.  -- admin')
  const row = sql(url, `SELECT id, name, email, role, CASE WHEN active THEN 'on' ELSE 'off' END
                          FROM users WHERE lower(email) = ${lit(login.toLowerCase())}`)
  if (!row) die(`There is no account "${login}". See them all with:  npm run admin:password -- --list`)
  const [id, name, email, role, active] = row.split('|')
  return { id: Number(id), name, email, role, active: active === 'on' }
}

/** Reads a line without showing it. Typed (a terminal) or piped, one line per call. */
let rest = ''
export function askHidden(question) {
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
        // Bracketed paste markers some terminals add around a paste.
        if (ch === '\u001b' && (chunk.startsWith('\u001b[200~', i) || chunk.startsWith('\u001b[201~', i))) {
          i += 5
          continue
        }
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
