import 'server-only'
import { q } from '@/lib/db'
import { clientIpFrom } from '@/lib/visitor/ip'

/**
 * The admin activity log (db/022, security brief 18 Dec 2026). It replaces
 * email alerts: there is no mail on these servers.
 *
 *   security  sign-in problems, locks, passwords, 2-step, people, settings
 *   change    every other change made in the admin: who, when, what, which
 *             fields
 *
 * NEVER passwords, codes, or what anybody typed into a form: `details` holds
 * field NAMES, ids and short labels only. Administrators read it in Admin ->
 * Activity log. A failure to write here never breaks the request it is about.
 */
export type ActivityKind = 'security' | 'change'
export type Who = { id: number; name: string } | null

export function requestIp(req: Request): string | null {
  return clientIpFrom(req.headers, 'x-forwarded-for')
}

/** "Chrome on Windows" — enough to recognise a browser, nothing more. */
export function browserLabel(ua: string | null | undefined): string {
  const s = ua ?? ''
  if (!s) return 'Unknown browser'
  const browser = /Edg\//.test(s) ? 'Edge' : /OPR\//.test(s) ? 'Opera' : /Firefox\//.test(s) ? 'Firefox'
    : /Chrome\//.test(s) ? 'Chrome' : /Safari\//.test(s) ? 'Safari' : /node|curl|wget|python/i.test(s) ? 'Script' : 'Browser'
  const os = /Windows/.test(s) ? 'Windows' : /iPhone|iPad/.test(s) ? 'iPhone' : /Android/.test(s) ? 'Android'
    : /Mac OS X/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : ''
  return os ? `${browser} on ${os}` : browser
}

export async function logActivity(entry: {
  kind: ActivityKind
  action: string
  who?: Who
  /** When there is no signed-in person: the name typed at sign-in, "server command"... */
  whoName?: string | null
  target?: string | null
  details?: Record<string, unknown> | null
  req?: Request | null
}): Promise<void> {
  try {
    await q(
      `INSERT INTO activity_log (kind, action, user_id, user_name, target, details, ip, browser)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)`,
      [
        entry.kind, entry.action.slice(0, 120),
        entry.who?.id ?? null,
        (entry.who?.name ?? entry.whoName ?? null)?.slice(0, 120) ?? null,
        entry.target?.slice(0, 300) ?? null,
        entry.details ? JSON.stringify(entry.details).slice(0, 4000) : null,
        entry.req ? requestIp(entry.req) : null,
        entry.req ? browserLabel(entry.req.headers.get('user-agent')) : null,
      ],
    )
  } catch (err) {
    console.error('[activity] not logged:', (err as Error).message)
  }
}

/** Security actions the dashboard warning and the menu badge count. */
export const ACTIONS = {
  wrongPassword: 'Wrong password',
  wrongCode: 'Wrong 2-step code',
  locked: 'Account locked',
  unlocked: 'Account unlocked',
  ipBlocked: 'Too many wrong tries from one IP',
  newBrowser: 'Signed in from a new browser',
  passwordChanged: 'Password changed',
  tempPassword: 'Temporary password set',
  twoStepOn: '2-step sign-in turned on',
  twoStepOff: '2-step sign-in turned off',
  backupCodes: 'New backup codes made',
  backupUsed: 'Backup code used',
  userAdded: 'Person added',
  roleChanged: 'Role changed',
  deactivated: 'Account switched off',
  reactivated: 'Account switched on',
  settings: 'Settings changed',
} as const

/** Locks and wrong passwords in the last 24 hours. */
export async function securityAlerts(): Promise<{ locks: number; wrong: number; warn: boolean }> {
  try {
    const [r] = await q<{ locks: string; wrong: string }>(`
      SELECT count(*) FILTER (WHERE action = $1) AS locks,
             count(*) FILTER (WHERE action IN ($2, $3)) AS wrong
        FROM activity_log WHERE kind = 'security' AND at > now() - interval '24 hours'`,
      [ACTIONS.locked, ACTIONS.wrongPassword, ACTIONS.wrongCode])
    const locks = Number(r?.locks ?? 0), wrong = Number(r?.wrong ?? 0)
    return { locks, wrong, warn: locks > 0 || wrong >= 5 }
  } catch {
    return { locks: 0, wrong: 0, warn: false }
  }
}
