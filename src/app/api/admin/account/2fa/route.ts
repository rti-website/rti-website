import { one } from '@/lib/db'
import { guard, json, body } from '@/lib/admin-route'
import { verifyPassword } from '@/lib/auth'
import { ACTIONS, logActivity } from '@/lib/activity'
import {
  checkCode, decryptSecret, encryptSecret, hashBackupCode, newBackupCodes, newSecret, otpauthUrl, qrSvg, spaced,
} from '@/lib/totp'

/**
 * My 2-step sign-in (security brief, 18 Dec 2026). Body { action }:
 *   start    a new secret (kept, encrypted, as "pending"): QR code + key
 *   confirm  { code } from the app: 2-step is on; ten backup codes, once
 *   off      { password }: 2-step off
 *   codes    { password }: ten new backup codes (the old ones stop working)
 */
export const POST = guard(async ({ user, req }) => {
  const input = await body<{ action: string; code: string; password: string }>(req)
  const who = { id: user.id, name: user.name }

  if (input.action === 'start') {
    const secret = newSecret()
    await one('UPDATE users SET totp_pending = $2 WHERE id = $1 RETURNING id', [user.id, encryptSecret(secret)])
    const url = otpauthUrl(secret, user.email)
    return json({ qr: qrSvg(url), key: spaced(secret) })
  }

  if (input.action === 'confirm') {
    const row = await one<{ totp_pending: string | null }>('SELECT totp_pending FROM users WHERE id = $1', [user.id])
    const secret = row?.totp_pending ? decryptSecret(row.totp_pending) : null
    if (!secret) return json({ error: 'Start again: press Turn on 2-step.' }, 400)
    const step = checkCode(secret, String(input.code ?? ''), 0)
    if (step === null) return json({ error: 'That code is not right. Check the app and try again.' }, 400)
    const codes = newBackupCodes()
    await one(`UPDATE users SET totp_secret = totp_pending, totp_pending = NULL, totp_enabled = true,
                 totp_last_step = $2, backup_codes = $3 WHERE id = $1 RETURNING id`,
      [user.id, step, codes.map(hashBackupCode)])
    await logActivity({ kind: 'security', action: ACTIONS.twoStepOn, who, target: user.name, req })
    return json({ ok: true, codes })
  }

  if (input.action === 'off' || input.action === 'codes') {
    const row = await one<{ password_hash: string; totp_enabled: boolean }>(
      'SELECT password_hash, totp_enabled FROM users WHERE id = $1', [user.id])
    if (!row || !(await verifyPassword(String(input.password ?? ''), row.password_hash))) {
      return json({ error: 'Your password is not right.' }, 400)
    }
    if (!row.totp_enabled) return json({ error: '2-step sign-in is not on.' }, 400)
    if (input.action === 'off') {
      await one(`UPDATE users SET totp_enabled = false, totp_secret = NULL, totp_pending = NULL,
                   backup_codes = '{}', totp_last_step = 0 WHERE id = $1 RETURNING id`, [user.id])
      await logActivity({ kind: 'security', action: ACTIONS.twoStepOff, who, target: user.name, req })
      return json({ ok: true })
    }
    const codes = newBackupCodes()
    await one('UPDATE users SET backup_codes = $2 WHERE id = $1 RETURNING id', [user.id, codes.map(hashBackupCode)])
    await logActivity({ kind: 'security', action: ACTIONS.backupCodes, who, target: user.name, req })
    return json({ ok: true, codes })
  }

  return json({ error: 'Unknown action.' }, 400)
})
