import { NextResponse } from 'next/server'
import { one } from '@/lib/db'
import { createSession, currentUser, destroySession, dummyHash, pendingUser, verifyPassword } from '@/lib/auth'
import { sameOrigin } from '@/lib/admin-route'
import { apiNotFound, apiPassOk } from '@/lib/admin-path'
import { ACTIONS, logActivity, requestIp } from '@/lib/activity'
import { addAccountFailure, addIpFailure, ipMessage, ipWaitMinutes, lockMessage, lockState, padTo } from '@/lib/login-guard'
import { SIGN_IN_COLUMNS, afterRightPassword, afterSignIn, type SignInRow } from '@/lib/sign-in'

/**
 * GET = who am I · POST = sign in (password) · DELETE = sign out.
 * The 2-step code, when the account has it, goes to ./code/.
 *
 * Security brief, 18 Dec 2026: the lock ladder and the per-IP limit
 * (src/lib/login-guard.ts); a wrong username and a wrong password answer
 * the same words in the same time; nothing here says which half was wrong.
 */
export async function GET(req: Request) {
  if (!apiPassOk(req)) return apiNotFound()
  try {
    const user = await currentUser()
    if (user) return NextResponse.json({ user })
    const pending = await pendingUser()
    return NextResponse.json({ user: null, twoStep: Boolean(pending) })
  } catch (err) {
    return NextResponse.json({ user: null, error: (err as Error).message, setup: true }, { status: 500 })
  }
}

const BAD = 'That sign-in and password do not match.'

export async function POST(req: Request) {
  if (!apiPassOk(req)) return apiNotFound()
  const started = Date.now()
  if (!sameOrigin(req)) return NextResponse.json({ error: 'That request did not come from the admin.' }, { status: 403 })
  let payload: { email?: string; password?: string } = {}
  try { payload = await req.json() } catch { /* empty body */ }
  // The field is called email because the column is. It also accepts a short
  // username — "admin" — which is stored in that same column.
  const email = (payload.email ?? '').trim().toLowerCase()
  const password = payload.password ?? ''
  if (!email || !password) {
    return NextResponse.json({ error: 'Enter your email or username, and your password.' }, { status: 400 })
  }

  try {
    const ip = requestIp(req)
    const wait = await ipWaitMinutes(ip)
    if (wait > 0) {
      return NextResponse.json({ error: ipMessage(wait) }, { status: 429, headers: { 'retry-after': String(wait * 60) } })
    }

    const row = await one<SignInRow>(`SELECT ${SIGN_IN_COLUMNS} FROM users WHERE lower(email) = $1`, [email])
    const usable = row && row.active && row.password_hash
    // Always one argon2 check, real or not, so every wrong answer costs the same.
    const right = usable ? await verifyPassword(password, row.password_hash) : (await verifyPassword(password, await dummyHash()), false)

    if (usable) {
      const lock = await lockState(row.id)
      if (lock.locked) {
        if (!right) await addIpFailure(ip)
        await padTo(started)
        return NextResponse.json({ error: lockMessage(lock), locked: true }, { status: 423 })
      }
    }

    if (!right || !usable) {
      const ipNowWaits = await addIpFailure(ip)
      await logActivity({ kind: 'security', action: ACTIONS.wrongPassword, who: usable ? { id: row.id, name: row.name } : null,
        whoName: usable ? null : email.slice(0, 60), target: email.slice(0, 60), req })
      if (ipNowWaits) await logActivity({ kind: 'security', action: ACTIONS.ipBlocked, whoName: email.slice(0, 60), req })
      if (usable) {
        const after = await addAccountFailure(row.id)
        if (after.justLocked) {
          await logActivity({ kind: 'security', action: ACTIONS.locked, who: { id: row.id, name: row.name },
            details: { step: after.stage, until: after.forever ? 'an administrator unlocks it' : `${after.minutes} minutes` }, req })
          await padTo(started)
          return NextResponse.json({ error: lockMessage(after), locked: true }, { status: 423 })
        }
      }
      await padTo(started)
      return NextResponse.json({ error: BAD }, { status: 401 })
    }

    await afterRightPassword(row, password)

    if (row.totp_enabled) {
      await createSession(row.id, { stage: 'mfa', userAgent: req.headers.get('user-agent') ?? undefined, ip })
      return NextResponse.json({ twoStep: true })
    }

    await createSession(row.id, { userAgent: req.headers.get('user-agent') ?? undefined, ip })
    await afterSignIn(row, req)
    return NextResponse.json({ user: await currentUserAfter(row.id) })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message, setup: true }, { status: 500 })
  }
}

/* The cookie was only just set, so read the person back from the row. */
async function currentUserAfter(id: number) {
  return one('SELECT id, email, name, role, must_change_password AS "mustChange" FROM users WHERE id = $1', [id])
}

export async function DELETE(req: Request) {
  if (!apiPassOk(req)) return apiNotFound()
  await destroySession()
  return NextResponse.json({ ok: true })
}
