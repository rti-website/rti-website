import 'server-only'
import { createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto'
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2'
import { promisify } from 'node:util'
import { cookies } from 'next/headers'
import { one, q } from '@/lib/db'

/**
 * Login and sessions for the admin, on node:crypto and argon2id.
 *
 * No auth library (CLAUDE.md rule 10): a hashed password, a random token, an
 * HMAC and, since 18 Dec 2026, an optional authenticator-app code
 * (src/lib/totp.ts). The sign-in steps, the lock ladder and the activity log
 * live in src/app/api/admin/session/ and src/lib/login-guard.ts.
 *
 * Passwords: argon2id (see hashPassword); the admin:password command writes
 * the same format. `scripts/db-setup.mjs` and `make-user.mjs` still write
 * scrypt, which verifies and is upgraded at that first sign-in.
 *
 * Sessions: a random id stored in the database — so revoking one really revokes
 * it — carried in a cookie alongside an HMAC of that id, so a guessed or
 * tampered cookie is rejected before it ever reaches Postgres.
 */
/* promisify() picks the 3-argument overload, which drops the cost parameters we
   need, so the promise form is typed here rather than inferred. */
type ScryptOpts = { N: number; r: number; p: number; maxmem: number }
const scrypt = promisify(_scrypt) as unknown as
  (password: string, salt: Buffer, keylen: number, opts: ScryptOpts) => Promise<Buffer>

export const SESSION_COOKIE = 'rti_admin_session'
const DAYS = 14
/** Signed out after this long with no request (security brief, 18 Dec 2026). */
export const IDLE_HOURS = 12
/** How long a password-accepted, waiting-for-the-code half sign-in lasts. */
const MFA_MINUTES = 5

export type Role = 'administrator' | 'team_lead' | 'editor' | 'author' | 'agent' | 'ads'
export type AdminUser = {
  id: number; email: string; name: string; role: Role
  /** Signed in with a temporary password or one that breaks the rule. */
  mustChange: boolean
  /** The session this request came with (to keep it when signing out others). */
  sessionId: string
}

/**
 * The roles, with the words the admin screens print (security brief, 18 Dec
 * 2026: Administrator, Team lead, Editor, Content writer; Sales agent and Ads
 * manager kept because the lead workflow runs on them; the old SEO role was
 * folded into Editor by db/022). What each may do is ONE table,
 * src/lib/permissions.ts, checked on the server for every request.
 *
 * `author` is labelled "Content writer"; the column keeps the old value so
 * nothing else had to be migrated.
 */
export const ROLES = [
  { id: 'administrator', label: 'Administrator', blurb: 'Everything, including people, settings and the activity log.' },
  { id: 'team_lead', label: 'Team lead', blurb: 'Everything except people, subscribers, settings and the activity log.' },
  { id: 'editor', label: 'Editor', blurb: 'All posts and pages, publishing, media, SEO and redirects, enquiries.' },
  { id: 'author', label: 'Content writer', blurb: 'Own posts (submit for review), page text drafts, SEO of own posts, uploading media. Cannot publish.' },
  { id: 'agent', label: 'Sales agent', blurb: 'Works the enquiries assigned to them and logs phone enquiries. Nothing else.' },
  { id: 'ads', label: 'Ads manager', blurb: 'Enquiries, lead workflow, subscribers and Google & Tracking. Can view the content screens, not change them.' },
] as const satisfies ReadonlyArray<{ id: Role; label: string; blurb: string }>

export const roleLabel = (r: string) => ROLES.find((x) => x.id === r)?.label ?? r

function secret(): string {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s || s.length < 32) {
    throw new Error('ADMIN_SESSION_SECRET must be set to at least 32 characters. See .env.example.')
  }
  return s
}

/**
 * Passwords are stored with argon2id (security brief, 18 Dec 2026), OWASP's
 * first choice: memory hard, per-password salt, parameters in the string
 * ($argon2id$v=19$m=19456,t=2,p=1$...). Older scrypt hashes
 * ("scrypt$N$r$p$salt$hash") still verify and are replaced with argon2id at
 * that person's next sign-in (see needsRehash and the session route).
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password)
}

export function needsRehash(stored: string): boolean {
  return !stored.startsWith('$argon2id$')
}

/* A real argon2id hash of a random string: checked against when the account
   does not exist, so a wrong username takes as long as a wrong password. */
let dummy: Promise<string> | null = null
export function dummyHash(): Promise<string> {
  dummy ??= argon2Hash(randomBytes(16).toString('hex'))
  return dummy
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored) return false
  if (stored.startsWith('$argon2')) {
    try { return await argon2Verify(stored, password) } catch { return false }
  }
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false
  const [, sN, sr, sp, saltHex, hashHex] = parts
  const salt = Buffer.from(saltHex ?? '', 'hex')
  const expected = Buffer.from(hashHex ?? '', 'hex')
  const got = await scrypt(password, salt, expected.length, {
    N: Number(sN), r: Number(sr), p: Number(sp), maxmem: 64 * 1024 * 1024,
  })
  // Constant time: a length check first, because timingSafeEqual throws on a mismatch.
  return got.length === expected.length && timingSafeEqual(got, expected)
}

const sign = (id: string) => createHmac('sha256', secret()).update(id).digest('base64url')

/**
 * Start a session. stage 'mfa' is the half way point of a 2-step sign-in:
 * the password was right, the code is still to come. It lasts five minutes
 * and currentUser() never accepts it.
 */
export async function createSession(userId: number, opts: { stage?: 'full' | 'mfa'; userAgent?: string; ip?: string | null } = {}): Promise<string> {
  const stage = opts.stage ?? 'full'
  const id = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + (stage === 'mfa' ? MFA_MINUTES * 60_000 : DAYS * 86_400_000))
  await q('INSERT INTO sessions (id, user_id, expires_at, user_agent, stage, ip, last_seen_at) VALUES ($1,$2,$3,$4,$5,$6,now())',
    [id, userId, expires, opts.userAgent?.slice(0, 400) ?? null, stage, opts.ip ?? null])
  await setSessionCookie(id, expires)
  return id
}

/** The half way session becomes a real one (right 2-step code). */
export async function finishSession(id: string): Promise<void> {
  const expires = new Date(Date.now() + DAYS * 86_400_000)
  await q(`UPDATE sessions SET stage = 'full', expires_at = $2, last_seen_at = now() WHERE id = $1`, [id, expires])
  await setSessionCookie(id, expires)
}

async function setSessionCookie(id: string, expires: Date): Promise<void> {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, `${id}.${sign(id)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: secureCookie(),
    path: '/',
    expires,
  })
}

/** Every other session of this person ends (their password just changed). */
export async function signOutOthers(userId: number, keep: string | null): Promise<number> {
  const rows = await q('DELETE FROM sessions WHERE user_id = $1 AND id <> $2 RETURNING 1', [userId, keep ?? ''])
  return rows.length
}

/** The session id in the cookie, if its signature is right. */
async function cookieSessionId(): Promise<string | null> {
  const jar = await cookies()
  const raw = jar.get(SESSION_COOKIE)?.value
  if (!raw) return null
  const [id, mac] = raw.split('.')
  if (!id || !mac) return null
  const expect = sign(id)
  if (mac.length !== expect.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null
  return id
}

/**
 * Whether the login cookie carries the Secure flag.
 *
 * Secure means a browser will only send it over HTTPS. That is exactly right
 * for the live site and must never be turned off there — an admin cookie that
 * travels in the clear is an admin cookie somebody else can pick up.
 *
 * !! BUT IT ALSO MEANS THE ADMIN CANNOT WORK OVER PLAIN HTTP TO AN IP ADDRESS,
 * which is what a dev box on a LAN is until somebody puts a proxy and a
 * certificate in front of it. On 18 Sep 2026 the dev server answered every
 * login with a 401 on the very next request: the browser accepted the cookie
 * and then, correctly, refused to send it back over http://192.168.90.152.
 * Nothing in the logs said why. `next dev` never hits this because Chrome
 * treats localhost as secure; `next start` on a LAN address hits it every time.
 *
 * ADMIN_ALLOW_HTTP=true is the opt-out, and it is spelled out as a separate
 * variable rather than inferred from the request for two reasons: inferring
 * from x-forwarded-proto trusts whatever proxy happens to be in front, and an
 * explicit flag is something scripts/check-static.mjs can refuse to let into a
 * production build, which it does. Take it out of .env.local once the dev site
 * is served over HTTPS again — it should be true for as short a time as it can.
 */
function secureCookie(): boolean {
  if (process.env.NODE_ENV !== 'production') return false   // next dev, localhost
  return process.env.ADMIN_ALLOW_HTTP !== 'true'
}

export async function destroySession(): Promise<void> {
  const jar = await cookies()
  const raw = jar.get(SESSION_COOKIE)?.value
  if (raw) {
    const [id] = raw.split('.')
    if (id) await q('DELETE FROM sessions WHERE id = $1', [id])
  }
  jar.delete(SESSION_COOKIE)
}

/**
 * The signed-in user, or null. Every admin route handler starts here.
 *
 * Signed out after IDLE_HOURS with no request (last_seen_at, refreshed at
 * most once a minute so a busy screen is not a write per request).
 */
export async function currentUser(): Promise<AdminUser | null> {
  const id = await cookieSessionId()
  if (!id) return null
  const row = await one<{ id: number; email: string; name: string; role: Role; active: boolean; must_change_password: boolean; idle: boolean; stale: boolean }>(
    `SELECT u.id, u.email, u.name, u.role, u.active, u.must_change_password,
            s.last_seen_at < now() - make_interval(hours => $2) AS idle,
            s.last_seen_at < now() - interval '1 minute' AS stale
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now() AND s.stage = 'full'`,
    [id, IDLE_HOURS],
  )
  if (!row || !row.active) return null
  if (row.idle) {
    await q('DELETE FROM sessions WHERE id = $1', [id])
    return null
  }
  if (row.stale) await q('UPDATE sessions SET last_seen_at = now() WHERE id = $1', [id])
  return { id: row.id, email: row.email, name: row.name, role: row.role, mustChange: row.must_change_password, sessionId: id }
}

/** The person half way through a 2-step sign-in (password right, code to come). */
export async function pendingUser(): Promise<{ sessionId: string; userId: number } | null> {
  const id = await cookieSessionId()
  if (!id) return null
  const row = await one<{ user_id: number }>(
    `SELECT user_id FROM sessions WHERE id = $1 AND stage = 'mfa' AND expires_at > now()`, [id])
  return row ? { sessionId: id, userId: row.user_id } : null
}

/* Who may do what is decided in src/lib/permissions.ts; these read the same
   table so a screen and its endpoint can never disagree. */
export const canPublish = (u: Pick<AdminUser, 'role'>) => u.role === 'administrator' || u.role === 'team_lead' || u.role === 'editor'
export const canManageSite = (u: Pick<AdminUser, 'role'>) => u.role === 'administrator'

/** Who may change a title tag, a description, robots, schema or a redirect on ANY post. */
export const canEditSeo = (u: Pick<AdminUser, 'role'>) => canPublish(u)

/** Who may change the words in a post (a writer only their own; see posts/[id]). */
export const canEditBody = (u: Pick<AdminUser, 'role'>) => u.role !== 'ads' && u.role !== 'agent'
