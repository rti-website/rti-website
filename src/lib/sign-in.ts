import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { one, q } from '@/lib/db'
import { hashPassword, needsRehash } from '@/lib/auth'
import { passwordProblem } from '@/lib/password-rule'
import { ACTIONS, logActivity } from '@/lib/activity'
import { resetAccount } from '@/lib/login-guard'

/**
 * The parts of a sign-in shared by the password step and the 2-step code
 * step (src/app/api/admin/session/). See the security brief, 18 Dec 2026.
 */
export type SignInRow = {
  id: number; name: string; email: string; role: string; password_hash: string; active: boolean
  must_change_password: boolean; totp_enabled: boolean
}

export const SIGN_IN_COLUMNS = 'id, name, email, role, password_hash, active, must_change_password, totp_enabled'

/**
 * Right after the password was found right: replace an old scrypt hash with
 * argon2id, and mark the account "must change" when the password breaks
 * today's rule (it was set before the rule, or by an administrator).
 */
export async function afterRightPassword(row: SignInRow, password: string): Promise<boolean> {
  const weak = passwordProblem(password, { name: row.name, login: row.email, email: row.email }) !== null
  const rehash = needsRehash(row.password_hash) ? await hashPassword(password) : null
  if (rehash || (weak && !row.must_change_password)) {
    await q(`UPDATE users SET password_hash = COALESCE($2, password_hash),
                              must_change_password = must_change_password OR $3
              WHERE id = $1`, [row.id, rehash, weak])
  }
  return row.must_change_password || weak
}

const BROWSER_COOKIE = 'rti_admin_browser'

/** A finished sign-in: the ladder reset, last active, and the new-browser line. */
export async function afterSignIn(row: Pick<SignInRow, 'id' | 'name'>, req: Request): Promise<void> {
  await resetAccount(row.id)
  await one('UPDATE users SET last_active_at = now() WHERE id = $1 RETURNING id', [row.id])

  /* A long-lived random cookie names this browser; only its hash is stored. */
  const jar = await cookies()
  let token = jar.get(BROWSER_COOKIE)?.value ?? ''
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    token = randomBytes(24).toString('base64url')
    jar.set(BROWSER_COOKIE, token, {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge: 400 * 86_400,
      secure: process.env.NODE_ENV === 'production' && process.env.ADMIN_ALLOW_HTTP !== 'true',
    })
  }
  const browser = createHash('sha256').update(token).digest('hex')
  try {
    const known = await one<{ first: boolean }>(`
      INSERT INTO admin_browsers (user_id, browser) VALUES ($1, $2)
      ON CONFLICT (user_id, browser) DO UPDATE SET last_seen = now()
      RETURNING (xmax = 0) AS first`, [row.id, browser])
    if (known?.first) {
      await logActivity({ kind: 'security', action: ACTIONS.newBrowser, who: { id: row.id, name: row.name }, req })
    }
  } catch (err) { console.error('[sign-in]', (err as Error).message) }
}
