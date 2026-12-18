import { one } from '@/lib/db'
import { guard, json } from '@/lib/admin-route'

/** My account (security brief, 18 Dec 2026): what the screen shows about me. */
export const GET = guard(async ({ user }) => {
  const row = await one<{ two_step: boolean; backup_left: number; password_changed_at: string | null }>(
    `SELECT totp_enabled AS two_step, cardinality(backup_codes) AS backup_left, password_changed_at
       FROM users WHERE id = $1`, [user.id])
  return json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role, mustChange: user.mustChange },
    twoStep: row?.two_step ?? false,
    backupLeft: row?.backup_left ?? 0,
    passwordChangedAt: row?.password_changed_at ?? null,
  })
})
