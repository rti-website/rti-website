import { createHmac } from 'node:crypto'

/**
 * The admin's secret address (security review, 17 Dec 2026: "the admin panel
 * is publicly reachable at an easy address and protected by a weak password").
 *
 * ADMIN_PATH in the server's .env.local (never in the code, git, robots.txt
 * or a sitemap) names the one address the admin opens at:
 *
 *   ADMIN_PATH=staff-ca9txvj4zvbfrg76   ->  https://www.recycletechnologies.com/staff-ca9txvj4zvbfrg76/
 *
 * With it set when the site is BUILT, next.config.ts (adminGate):
 *   - serves the admin page at /<ADMIN_PATH>/ and gives the browser the
 *     "pass" cookie (httpOnly, Secure, SameSite=Lax, 30 days; its value is an
 *     HMAC of the path with ADMIN_SESSION_SECRET);
 *   - answers /admin/... with the site's ordinary "Page not found";
 *   - answers /api/admin/... (sign-in included) with the same 404 unless the
 *     request carries that "pass", so a script cannot try passwords against
 *     the sign-in API without knowing the address.
 * They are rewrites and headers in next.config rather than code in
 * src/proxy.ts because a proxy rewrite announces itself in an
 * x-middleware-rewrite response header, which a real missing page does not
 * have. Changing ADMIN_PATH therefore needs a rebuild (npm run build).
 * Without it (a laptop, `next dev`) the admin stays at /admin/ as before.
 *
 * Plain functions on node:crypto, no 'server-only': next.config imports them.
 */
export const PASS_COOKIE = 'pass'
export const PASS_DAYS = 30

/** The secret path, cleaned: a-z, 0-9 and hyphens, 12 to 64 long. null when unset or unusable. */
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

/** What the "pass" cookie holds: tied to this path and this server's secret. */
export function passValue(): string | null {
  const p = adminPath()
  const s = process.env.ADMIN_SESSION_SECRET
  if (!p || !s || s.length < 32) return null
  return createHmac('sha256', s).update(`admin-pass:${p}`).digest('hex')
}
