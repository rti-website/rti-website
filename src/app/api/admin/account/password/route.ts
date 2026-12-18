import { one } from '@/lib/db'
import { guard, json, body } from '@/lib/admin-route'
import { hashPassword, signOutOthers, verifyPassword } from '@/lib/auth'
import { passwordProblem } from '@/lib/password-rule'
import { ACTIONS, logActivity } from '@/lib/activity'

/**
 * Change my own password (security brief, 18 Dec 2026). Also what the
 * "Choose a new password" box sends after a temporary password: this is one
 * of the two admin paths open while a password still has to be changed
 * (src/lib/admin-route.ts). Every other session of mine is signed out.
 */
export const POST = guard(async ({ user, req }) => {
  const input = await body<{ current: string; next: string }>(req)
  const current = input.current ?? ''
  const next = input.next ?? ''
  const row = await one<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [user.id])
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    return json({ error: 'Your current password is not right.' }, 400)
  }
  const problem = passwordProblem(next, { name: user.name, login: user.email, email: user.email })
  if (problem) return json({ error: problem }, 400)
  if (next === current) return json({ error: 'Choose a password different from the one you have now.' }, 400)

  await one(`UPDATE users SET password_hash = $2, must_change_password = false, password_changed_at = now()
              WHERE id = $1 RETURNING id`, [user.id, await hashPassword(next)])
  const others = await signOutOthers(user.id, user.sessionId)
  await logActivity({ kind: 'security', action: ACTIONS.passwordChanged, who: { id: user.id, name: user.name },
    target: user.name, details: { signedOutElsewhere: others }, req })
  return json({ ok: true, signedOutElsewhere: others })
})
