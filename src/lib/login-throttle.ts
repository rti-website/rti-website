import 'server-only'
import { q } from '@/lib/db'

/**
 * Failed admin sign-ins, counted and locked out (security review, 17 Dec
 * 2026). An account gets ACCOUNT_LIMIT tries and a connection (IP address)
 * IP_LIMIT tries within WINDOW; after that every sign-in for it answers "too
 * many attempts" until the lock runs out, right password or not, so a
 * password cannot be guessed by trying many. A good sign-in clears the
 * account (not the address).
 *
 * Kept in the login_throttle table (db/021) so a lock survives a restart and
 * scripts/set-admin-password.mjs can clear it. Before that migration has run,
 * counted in this process's memory instead.
 */
const ACCOUNT_LIMIT = 5
const IP_LIMIT = 20
const WINDOW_MIN = 15
const LOCK_MIN = 15

type Row = { key: string; fails: number; first_fail_at: Date; locked_until: Date | null }
const memory = new Map<string, Row>()
const noTable = (err: unknown) => (err as { code?: string }).code === '42P01'

export const throttleKeys = (login: string, ip: string | null) => [`u:${login}`, ...(ip ? [`ip:${ip}`] : [])]

/** Minutes left on the longest lock among these keys; 0 when sign-in may be tried. */
export async function lockedFor(keys: string[]): Promise<number> {
  let rows: Row[]
  try {
    rows = await q<Row>('SELECT key, fails, first_fail_at, locked_until FROM login_throttle WHERE key = ANY($1)', [keys])
  } catch (err) {
    if (!noTable(err)) throw err
    rows = keys.map((k) => memory.get(k)).filter((r): r is Row => !!r)
  }
  const now = Date.now()
  const ms = Math.max(0, ...rows.map((r) => (r.locked_until ? new Date(r.locked_until).getTime() - now : 0)))
  return Math.ceil(ms / 60_000)
}

/** One more failed try for each key; locks the ones that reach their limit. */
export async function addFailure(keys: string[]): Promise<void> {
  for (const key of keys) {
    const limit = key.startsWith('ip:') ? IP_LIMIT : ACCOUNT_LIMIT
    try {
      await q(`
        INSERT INTO login_throttle (key, fails, first_fail_at) VALUES ($1, 1, now())
        ON CONFLICT (key) DO UPDATE SET
          fails = CASE WHEN login_throttle.first_fail_at < now() - make_interval(mins => $2) THEN 1 ELSE login_throttle.fails + 1 END,
          first_fail_at = CASE WHEN login_throttle.first_fail_at < now() - make_interval(mins => $2) THEN now() ELSE login_throttle.first_fail_at END`,
        [key, WINDOW_MIN])
      await q(`UPDATE login_throttle SET locked_until = now() + make_interval(mins => $2), fails = 0, first_fail_at = now()
               WHERE key = $1 AND fails >= $3`, [key, LOCK_MIN, limit])
    } catch (err) {
      if (!noTable(err)) throw err
      const now = new Date()
      const r = memory.get(key)
      const fresh = !r || now.getTime() - r.first_fail_at.getTime() > WINDOW_MIN * 60_000
      const row: Row = fresh ? { key, fails: 1, first_fail_at: now, locked_until: r?.locked_until ?? null } : { ...r, fails: r.fails + 1 }
      if (row.fails >= limit) { row.locked_until = new Date(now.getTime() + LOCK_MIN * 60_000); row.fails = 0; row.first_fail_at = now }
      memory.set(key, row)
    }
  }
}

/** A good sign-in: the account starts again from zero. */
export async function clearAccount(login: string): Promise<void> {
  try {
    await q('DELETE FROM login_throttle WHERE key = $1', [`u:${login}`])
  } catch (err) {
    if (!noTable(err)) throw err
    memory.delete(`u:${login}`)
  }
}
