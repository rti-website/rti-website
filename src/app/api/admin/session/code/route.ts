import { NextResponse } from 'next/server'
import { one } from '@/lib/db'
import { destroySession, finishSession, pendingUser } from '@/lib/auth'
import { sameOrigin } from '@/lib/admin-route'
import { apiNotFound, apiPassOk } from '@/lib/admin-path'
import { ACTIONS, logActivity, requestIp } from '@/lib/activity'
import { addAccountFailure, addIpFailure, ipMessage, ipWaitMinutes, lockMessage, lockState, padTo } from '@/lib/login-guard'
import { checkCode, decryptSecret, hashBackupCode, looksLikeBackup } from '@/lib/totp'
import { afterSignIn } from '@/lib/sign-in'

/**
 * Step two of a 2-step sign-in (security brief, 18 Dec 2026): the 6-digit
 * code from the authenticator app, or one of the backup codes. Only after
 * the password step (a session in stage 'mfa', five minutes). Wrong codes
 * climb the same lock ladder as wrong passwords; a code works once.
 */
export async function POST(req: Request) {
  if (!apiPassOk(req)) return apiNotFound()
  const started = Date.now()
  if (!sameOrigin(req)) return NextResponse.json({ error: 'That request did not come from the admin.' }, { status: 403 })
  const pending = await pendingUser()
  if (!pending) return NextResponse.json({ error: 'Sign in with your password first.', restart: true }, { status: 401 })

  let payload: { code?: string } = {}
  try { payload = await req.json() } catch { /* empty */ }
  const code = String(payload.code ?? '').trim()
  if (!code) return NextResponse.json({ error: 'Enter the code from your app.' }, { status: 400 })

  const ip = requestIp(req)
  const wait = await ipWaitMinutes(ip)
  if (wait > 0) return NextResponse.json({ error: ipMessage(wait) }, { status: 429 })

  const row = await one<{ id: number; name: string; active: boolean; totp_secret: string | null; totp_last_step: string }>(
    'SELECT id, name, active, totp_secret, totp_last_step FROM users WHERE id = $1', [pending.userId])
  if (!row || !row.active) { await destroySession(); return NextResponse.json({ error: 'Sign in again.', restart: true }, { status: 401 }) }

  const lock = await lockState(row.id)
  if (lock.locked) {
    await destroySession()
    return NextResponse.json({ error: lockMessage(lock), locked: true, restart: true }, { status: 423 })
  }

  let ok = false
  let usedBackup = false
  if (looksLikeBackup(code)) {
    const gone = await one<{ left: number }>(`
      UPDATE users SET backup_codes = array_remove(backup_codes, $2)
       WHERE id = $1 AND $2 = ANY(backup_codes)
       RETURNING cardinality(backup_codes) AS left`, [row.id, hashBackupCode(code)])
    if (gone) { ok = true; usedBackup = true
      await logActivity({ kind: 'security', action: ACTIONS.backupUsed, who: { id: row.id, name: row.name }, details: { left: gone.left }, req }) }
  } else {
    const secret = row.totp_secret ? decryptSecret(row.totp_secret) : null
    const step = secret ? checkCode(secret, code, Number(row.totp_last_step)) : null
    if (step !== null) {
      // Only if nobody used a later step meanwhile: the same code never works twice.
      const took = await one('UPDATE users SET totp_last_step = $2 WHERE id = $1 AND totp_last_step < $2 RETURNING id', [row.id, step])
      ok = Boolean(took)
    }
  }

  if (!ok) {
    const ipNowWaits = await addIpFailure(ip)
    await logActivity({ kind: 'security', action: ACTIONS.wrongCode, who: { id: row.id, name: row.name }, req })
    if (ipNowWaits) await logActivity({ kind: 'security', action: ACTIONS.ipBlocked, who: { id: row.id, name: row.name }, req })
    const after = await addAccountFailure(row.id)
    if (after.justLocked) {
      await logActivity({ kind: 'security', action: ACTIONS.locked, who: { id: row.id, name: row.name },
        details: { step: after.stage, until: after.forever ? 'an administrator unlocks it' : `${after.minutes} minutes` }, req })
      await destroySession()
      await padTo(started)
      return NextResponse.json({ error: lockMessage(after), locked: true, restart: true }, { status: 423 })
    }
    await padTo(started)
    return NextResponse.json({ error: 'That code is not right. Check the app and try again.' }, { status: 401 })
  }

  await finishSession(pending.sessionId)
  await afterSignIn(row, req)
  const user = await one('SELECT id, email, name, role, must_change_password AS "mustChange" FROM users WHERE id = $1', [row.id])
  return NextResponse.json({ user, usedBackup })
}
