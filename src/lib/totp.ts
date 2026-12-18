import 'server-only'
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { renderSVG } from 'uqr'

/**
 * 2-step sign-in with an authenticator app (Google or Microsoft
 * Authenticator, security brief 18 Dec 2026). No email, no SMS.
 *
 *   TOTP, RFC 6238: HMAC-SHA1, 30-second steps, 6 digits, one step either
 *   side allowed for a phone clock that is a little off. The step a code was
 *   accepted for is stored (users.totp_last_step) and only a LATER step is
 *   accepted after it, so the same code cannot be used twice.
 *
 *   The secret is stored encrypted, AES-256-GCM, with a key derived (HKDF)
 *   from ADMIN_SESSION_SECRET. A database copy alone does not give it away.
 *   Changing ADMIN_SESSION_SECRET therefore turns every 2-step off in effect:
 *   the codes stop matching (turn it off with npm run admin:2fa-off).
 *
 *   Backup codes: ten, shown once. Only an HMAC of each is stored; a used one
 *   is removed.
 */
const STEP_SECONDS = 30
const DIGITS = 6
const ISSUER = 'RTI Publisher'

function sessionSecret(): string {
  const s = process.env.ADMIN_SESSION_SECRET
  if (!s || s.length < 32) throw new Error('ADMIN_SESSION_SECRET must be set to at least 32 characters.')
  return s
}
const key = (info: string) => Buffer.from(hkdfSync('sha256', sessionSecret(), 'rti-admin-2step', info, 32))

/* ---------------------------------------------------------------- base32 -- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
export function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = ''
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5 }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31]
  return out
}
export function base32Decode(text: string): Buffer {
  const clean = text.toUpperCase().replace(/[^A-Z2-7]/g, '')
  let bits = 0, value = 0
  const out: number[] = []
  for (const ch of clean) {
    value = (value << 5) | B32.indexOf(ch); bits += 5
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8 }
  }
  return Buffer.from(out)
}

/* ------------------------------------------------------------------ codes -- */
export function newSecret(): string {
  return base32Encode(randomBytes(20))
}

export function codeAt(secret: string, step: number): string {
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(step))
  const mac = createHmac('sha1', base32Decode(secret)).update(msg).digest()
  const off = mac[mac.length - 1]! & 0xf
  const n = ((mac[off]! & 0x7f) << 24) | (mac[off + 1]! << 16) | (mac[off + 2]! << 8) | mac[off + 3]!
  return String(n % 10 ** DIGITS).padStart(DIGITS, '0')
}

export const stepNow = (at = Date.now()) => Math.floor(at / 1000 / STEP_SECONDS)

/**
 * The step this code is good for, or null. Only steps after `lastStep` count,
 * so a code that was already used (or an older one) is refused.
 */
export function checkCode(secret: string, code: string, lastStep: number, at = Date.now()): number | null {
  const typed = code.replace(/\s+/g, '')
  if (!/^\d{6}$/.test(typed)) return null
  const now = stepNow(at)
  for (const step of [now, now - 1, now + 1]) {
    if (step <= lastStep) continue
    const want = codeAt(secret, step)
    if (timingSafeEqual(Buffer.from(want), Buffer.from(typed))) return step
  }
  return null
}

/** For the QR code and for typing in by hand. */
export function otpauthUrl(secret: string, account: string): string {
  const label = encodeURIComponent(`${ISSUER}:${account}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}&algorithm=SHA1&digits=${DIGITS}&period=${STEP_SECONDS}`
}

export function qrSvg(text: string): string {
  return renderSVG(text, { border: 2, pixelSize: 6, whiteColor: '#ffffff', blackColor: '#111111' })
}

/** "ABCD EFGH ..." — easier to type into the app by hand. */
export const spaced = (secret: string) => secret.replace(/(.{4})/g, '$1 ').trim()

/* ------------------------------------------------------------- encryption -- */
export function encryptSecret(secret: string): string {
  const iv = randomBytes(12)
  const c = createCipheriv('aes-256-gcm', key('totp-secret-v1'), iv)
  const ct = Buffer.concat([c.update(secret, 'utf8'), c.final()])
  return ['v1', iv.toString('base64url'), c.getAuthTag().toString('base64url'), ct.toString('base64url')].join('.')
}

export function decryptSecret(stored: string): string | null {
  const [v, iv, tag, ct] = stored.split('.')
  if (v !== 'v1' || !iv || !tag || !ct) return null
  try {
    const d = createDecipheriv('aes-256-gcm', key('totp-secret-v1'), Buffer.from(iv, 'base64url'))
    d.setAuthTag(Buffer.from(tag, 'base64url'))
    return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8')
  } catch {
    return null
  }
}

/* ----------------------------------------------------------- backup codes -- */
const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789'
export function newBackupCodes(n = 10): string[] {
  const one = () => {
    const bytes = randomBytes(8)
    const s = [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('')
    return `${s.slice(0, 4)}-${s.slice(4)}`
  }
  const set = new Set<string>()
  while (set.size < n) set.add(one())
  return [...set]
}

/** Whether the text typed looks like a backup code rather than a 6-digit code. */
export const looksLikeBackup = (text: string) => /^[a-z0-9]{4}-?[a-z0-9]{4}$/i.test(text.trim()) && !/^\d+$/.test(text.trim())

export function hashBackupCode(code: string): string {
  const norm = code.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
  return createHmac('sha256', key('backup-codes-v1')).update(norm).digest('hex')
}
