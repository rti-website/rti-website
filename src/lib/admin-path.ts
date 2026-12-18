import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * The admin's secret address (security review 17 Dec 2026; rebuilt 18 Dec).
 *
 * ADMIN_PATH in the server's .env.local (never in the code, git, robots.txt,
 * a sitemap or ANY file the build makes public) names the one address the
 * admin opens at:
 *
 *   ADMIN_PATH=staff-xxxxxxxxxxxxxxxx   ->  https://www.recycletechnologies.com/staff-xxxxxxxxxxxxxxxx/
 *
 * src/proxy.ts reads it AT RUN TIME (so it is never baked into a public
 * file) and:
 *   - rewrites /<ADMIN_PATH>/ to the admin page and gives the browser the
 *     "pass" cookie (httpOnly, Secure, SameSite=Lax, 30 days; an HMAC of the
 *     path with ADMIN_SESSION_SECRET);
 *   - lets /api/admin/... through only with that cookie.
 * Everything else under /admin/ and /api/admin/ gets the site's ordinary
 * "Page not found" from the blocking rules in next.config.ts (adminGate).
 * Without ADMIN_PATH (a laptop, `next dev`) the admin stays at /admin/.
 * scripts/check-admin-path.mjs fails a server build without it, or with the
 * path in any public file.
 *
 * Plain functions on node:crypto, no 'server-only': next.config and the
 * proxy import them.
 */
/** Set by src/proxy.ts only, on requests it has let into the admin. */
export const ADMIN_GATE_HEADER = 'x-rti-admin'
export const PASS_COOKIE = 'pass'
export const PASS_DAYS = 30

/** The secret path, cleaned: a-z, 0-9 and hyphens, 12 to 64 long. null when unset or unusable.
 *  (The build check insists on a word, a dash and 16+ letters and digits.) */
export function adminPath(): string | null {
  const raw = (process.env.ADMIN_PATH ?? '').trim().replace(/^\/+|\/+$/g, '').toLowerCase()
  return /^[a-z0-9-]{12,64}$/.test(raw) && raw !== 'admin' ? raw : null
}

/** Where the admin opens: /<secret>/ in production, /admin/ without one. */
export function adminBase(): string {
  return `/${adminPath() ?? 'admin'}/`
}

/** A link into the admin for an email (a lead, a report), through the secret address. */
export function adminUrl(origin: string, query = ''): string {
  return `${origin.replace(/\/+$/, '')}${adminBase()}${query}`
}

/**
 * For the admin API endpoints: does this request carry the right "pass"
 * cookie? Always true without ADMIN_PATH (a laptop). A request with NO pass
 * cookie never gets here (next.config answers 404); one with a wrong value
 * gets apiNotFound() from the endpoint.
 */
export function apiPassOk(req: Request): boolean {
  const want = passValue()
  if (!adminPath()) return true
  if (!want) return false
  const m = /(?:^|;\s*)pass=([^;]*)/.exec(req.headers.get('cookie') ?? '')
  const got = m?.[1] ?? ''
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want))
}

/** What a wrong "pass" gets: a plain 404, nothing about the admin. */
export function apiNotFound(): Response {
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } })
}

/** What the "pass" cookie holds: tied to this path and this server's secret. */
export function passValue(): string | null {
  const p = adminPath()
  const s = process.env.ADMIN_SESSION_SECRET
  if (!p || !s || s.length < 32) return null
  return createHmac('sha256', s).update(`admin-pass:${p}`).digest('hex')
}
