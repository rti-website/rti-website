import 'server-only'
import { one, q } from '@/lib/db'

/**
 * Sign-in protection (security brief, 18 Dec 2026). Both kept in the
 * database (db/021, db/022), so a restart clears nothing.
 *
 * THE LOCK LADDER, per account. Wrong passwords and wrong 2-step codes count
 * the same:
 *   3 wrong  -> locked 30 minutes
 *   3 more   -> locked 2 hours
 *   3 more   -> locked until an administrator unlocks it
 *               (Admin -> People & access, or npm run admin:unlock -- <name>)
 * While locked, a right password does NOT get in. A good sign-in puts the
 * account back at the bottom of the ladder.
 *
 * PER IP: 5 wrong tries from one address within 15 minutes -> that address
 * waits 15 minutes (whichever accounts it tried, real or not).
 */
const IP_LIMIT = 5
const IP_WINDOW_MIN = 15
const IP_WAIT_MIN = 15
export const LADDER = [30, 120] as const  // minutes for stage 1 and 2; stage 3 = until unlocked
const PER_STAGE = 3

/* ------------------------------------------------------------------ IP ---- */
export async function ipWaitMinutes(ip: string | null): Promise<number> {
  if (!ip) return 0
  try {
    const row = await one<{ m: number }>(
      `SELECT ceil(extract(epoch FROM locked_until - now()) / 60)::int AS m
         FROM login_throttle WHERE key = $1 AND locked_until > now()`, [`ip:${ip}`])
    return row?.m ?? 0
  } catch { return 0 }
}

/** One more wrong try from this address. True when it has just been made to wait. */
export async function addIpFailure(ip: string | null): Promise<boolean> {
  if (!ip) return false
  try {
    const row = await one<{ locked: boolean }>(`
      INSERT INTO login_throttle (key, fails, first_fail_at) VALUES ($1, 1, now())
      ON CONFLICT (key) DO UPDATE SET
        fails         = CASE WHEN login_throttle.first_fail_at < now() - make_interval(mins => $2) THEN 1 ELSE login_throttle.fails + 1 END,
        first_fail_at = CASE WHEN login_throttle.first_fail_at < now() - make_interval(mins => $2) THEN now() ELSE login_throttle.first_fail_at END
      RETURNING fails >= $3 AS locked`, [`ip:${ip}`, IP_WINDOW_MIN, IP_LIMIT])
    if (row?.locked) {
      await q(`UPDATE login_throttle SET locked_until = now() + make_interval(mins => $2), fails = 0, first_fail_at = now()
                WHERE key = $1`, [`ip:${ip}`, IP_WAIT_MIN])
      return true
    }
  } catch (err) { console.error('[login-guard]', (err as Error).message) }
  return false
}

export const ipMessage = (m: number) => `Too many wrong tries from this connection. Wait ${m} minute${m === 1 ? '' : 's'} and try again.`

/* ------------------------------------------------------------- account ---- */
export type LockState = { locked: boolean; forever: boolean; minutes: number; stage: number }

const LOCK_SQL = `lock_stage AS stage,
  (locked_until IS NOT NULL AND locked_until > now()) AS locked,
  (locked_until = 'infinity') AS forever,
  CASE WHEN locked_until IS NOT NULL AND locked_until > now() AND locked_until <> 'infinity'
       THEN ceil(extract(epoch FROM locked_until - now()) / 60)::int ELSE 0 END AS minutes`

export async function lockState(userId: number): Promise<LockState> {
  const row = await one<LockState>(`SELECT ${LOCK_SQL} FROM users WHERE id = $1`, [userId])
  return row ?? { locked: false, forever: false, minutes: 0, stage: 0 }
}

/**
 * One more wrong password or code for this account. Returns the state after
 * it, and whether this try is the one that locked it.
 */
export async function addAccountFailure(userId: number): Promise<LockState & { justLocked: boolean }> {
  const row = await one<LockState & { fails: number }>(`
    UPDATE users SET
      lock_fails   = CASE WHEN lock_fails + 1 >= ${PER_STAGE} THEN 0 ELSE lock_fails + 1 END,
      lock_stage   = CASE WHEN lock_fails + 1 >= ${PER_STAGE} THEN LEAST(lock_stage + 1, 3) ELSE lock_stage END,
      locked_until = CASE WHEN lock_fails + 1 >= ${PER_STAGE} THEN
                       CASE LEAST(lock_stage + 1, 3)
                         WHEN 1 THEN now() + make_interval(mins => ${LADDER[0]})
                         WHEN 2 THEN now() + make_interval(mins => ${LADDER[1]})
                         ELSE 'infinity'::timestamptz END
                     ELSE locked_until END
     WHERE id = $1 AND (locked_until IS NULL OR locked_until <= now())
     RETURNING lock_fails AS fails, ${LOCK_SQL}`, [userId])
  if (!row) return { ...(await lockState(userId)), justLocked: false }
  return { locked: row.locked, forever: row.forever, minutes: row.minutes, stage: row.stage, justLocked: row.locked }
}

/** A good sign-in, or an administrator's unlock: back to the bottom of the ladder. */
export async function resetAccount(userId: number): Promise<void> {
  await q('UPDATE users SET lock_stage = 0, lock_fails = 0, locked_until = NULL WHERE id = $1', [userId])
}

function duration(min: number): string {
  if (min < 60) return `${min} minute${min === 1 ? '' : 's'}`
  const h = Math.floor(min / 60), m = min % 60
  return `${h} hour${h === 1 ? '' : 's'}${m ? ` ${m} minute${m === 1 ? '' : 's'}` : ''}`
}

export function lockMessage(s: Pick<LockState, 'forever' | 'minutes'>): string {
  return s.forever
    ? 'This account is locked. Contact an administrator to unlock it.'
    : `This account is locked, try again in ${duration(Math.max(1, s.minutes))}.`
}

/** Wrong answers take at least this long, so a wrong username and a wrong password look the same. */
export const FAIL_MS = 800
export async function padTo(started: number, ms = FAIL_MS): Promise<void> {
  const wait = ms - (Date.now() - started)
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
}
