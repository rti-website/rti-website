import { one } from '@/lib/db'
import { guard, json, body } from '@/lib/admin-route'
import { hashPassword, roleLabel, ROLES, type Role } from '@/lib/auth'
import { passwordProblem } from '@/lib/password-rule'
import { ACTIONS, logActivity } from '@/lib/activity'
import { resetAccount } from '@/lib/login-guard'

/**
 * One account: change its role, rename it, give it a temporary password,
 * turn it off, unlock it, turn its 2-step off (security brief, 18 Dec 2026:
 * every one of these is written to the activity log).
 *
 * !! AN ADMINISTRATOR CANNOT LOCK THEMSELVES OUT. Demoting or deactivating your
 * own account, or the last remaining administrator, is refused here rather than
 * in the UI — the UI can be bypassed with one fetch from the console, and the
 * result is a site nobody can administer without a psql prompt.
 */

function idFrom(req: Request): number {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean)
  return Number(parts[parts.length - 1])
}

export const PATCH = guard(async ({ req, user }) => {
  const id = idFrom(req)
  if (!Number.isFinite(id)) return json({ error: 'Bad id.' }, 400)

  const input = await body<{ name: string; role: Role; active: boolean; password: string; action: 'unlock' | '2fa-off' }>(req)
  const target = await one<{ id: number; role: string; active: boolean; name: string; email: string }>(
    'SELECT id, role, active, name, email FROM users WHERE id = $1', [id])
  if (!target) return json({ error: 'No such account.' }, 404)
  const who = { id: user.id, name: user.name }
  const label = `${target.name} (${target.email})`

  /* The two buttons on the People & access row. */
  if (input.action === 'unlock') {
    await resetAccount(id)
    await logActivity({ kind: 'security', action: ACTIONS.unlocked, who, target: label, req })
    return json({ ok: true })
  }
  if (input.action === '2fa-off') {
    await one(`UPDATE users SET totp_enabled = false, totp_secret = NULL, totp_pending = NULL,
                 backup_codes = '{}', totp_last_step = 0 WHERE id = $1 RETURNING id`, [id])
    await logActivity({ kind: 'security', action: ACTIONS.twoStepOff, who, target: label, details: { by: 'administrator' }, req })
    return json({ ok: true })
  }

  const losingAnAdmin =
    target.role === 'administrator'
    && ((input.role !== undefined && input.role !== 'administrator') || input.active === false)

  if (losingAnAdmin) {
    if (target.id === user.id) {
      return json({ error: 'You cannot remove your own administrator access. Ask another administrator.' }, 409)
    }
    const others = await one<{ n: number }>(
      `SELECT count(*)::int AS n FROM users
        WHERE role = 'administrator' AND active AND id <> $1`, [id])
    if ((others?.n ?? 0) === 0) {
      return json({ error: 'This is the only administrator. Promote somebody else first.' }, 409)
    }
  }

  if (input.role !== undefined && !ROLES.some((r) => r.id === input.role)) {
    return json({ error: 'Unknown role.' }, 400)
  }
  const newPassword = input.password ? String(input.password) : ''
  if (newPassword) {
    const problem = passwordProblem(newPassword, { name: input.name ?? target.name, login: target.email, email: target.email })
    if (problem) return json({ error: problem }, 400)
  }

  const row = await one(
    `UPDATE users SET
       name          = COALESCE($2, name),
       role          = COALESCE($3, role),
       active        = COALESCE($4, active),
       password_hash = COALESCE($5, password_hash),
       must_change_password = CASE WHEN $5::text IS NULL THEN must_change_password ELSE true END
     WHERE id = $1
     RETURNING id, email, name, role, active, last_active_at, created_at, must_change_password AS temporary`,
    [
      id,
      input.name?.trim() || null,
      input.role ?? null,
      input.active ?? null,
      newPassword ? await hashPassword(newPassword) : null,
    ])

  if (input.role !== undefined && input.role !== target.role) {
    await logActivity({ kind: 'security', action: ACTIONS.roleChanged, who, target: label,
      details: { from: roleLabel(target.role), to: roleLabel(input.role) }, req })
  }
  if (input.active !== undefined && input.active !== target.active) {
    await logActivity({ kind: 'security', action: input.active ? ACTIONS.reactivated : ACTIONS.deactivated, who, target: label, req })
    if (!input.active) await one('DELETE FROM sessions WHERE user_id = $1 RETURNING 1', [id])
  }
  if (newPassword) {
    /* A temporary password: that person is signed out everywhere and must
       choose their own at the next sign-in. */
    await one('DELETE FROM sessions WHERE user_id = $1 RETURNING 1', [id])
    await resetAccount(id)
    await logActivity({ kind: 'security', action: ACTIONS.tempPassword, who, target: label, req })
  }
  if (input.name && input.name.trim() !== target.name) {
    await logActivity({ kind: 'security', action: 'Name changed', who, target: label, details: { to: input.name.trim() }, req })
  }

  return json({ user: row })
}, { role: ['administrator'] })

/**
 * Deactivate. There is deliberately no hard delete: posts point at author_id,
 * and an administrator who wants the row gone can say so at a psql prompt where
 * the consequences are visible.
 */
export const DELETE = guard(async ({ req, user }) => {
  const id = idFrom(req)
  if (id === user.id) return json({ error: 'You cannot deactivate your own account.' }, 409)

  const target = await one<{ role: string; name: string; email: string }>('SELECT role, name, email FROM users WHERE id = $1', [id])
  if (!target) return json({ error: 'No such account.' }, 404)
  if (target.role === 'administrator') {
    const others = await one<{ n: number }>(
      `SELECT count(*)::int AS n FROM users WHERE role = 'administrator' AND active AND id <> $1`, [id])
    if ((others?.n ?? 0) === 0) return json({ error: 'This is the only administrator.' }, 409)
  }

  await one('UPDATE users SET active = false WHERE id = $1 RETURNING id', [id])
  await one('DELETE FROM sessions WHERE user_id = $1 RETURNING 1', [id])
  await logActivity({ kind: 'security', action: ACTIONS.deactivated, who: { id: user.id, name: user.name },
    target: `${target.name} (${target.email})`, req })
  return json({ ok: true })
}, { role: ['administrator'] })
