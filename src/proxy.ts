import { timingSafeEqual } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import CASE_REDIRECTS from '../data/case-redirects.json'
import { ADMIN_GATE_HEADER, PASS_COOKIE, PASS_DAYS, adminPath, passValue } from './lib/admin-path'

/**
 * Redirects that differ from their destination only in letter case (1 Oct
 * 2026: /benefits-of-recycling-E-waste/ -> /benefits-of-recycling-e-waste/,
 * which a cell.com link points at).
 *
 * next.config redirects match without regard to case, so such a rule would
 * also catch the lowercase page and loop. These come from data/url-map.csv
 * like every other redirect; scripts/build-redirects.mjs writes them to
 * data/case-redirects.json instead of redirects.json. Here the path is
 * compared exactly.
 *
 * The matcher keeps this off every other request. It must list each source
 * in case-redirects.json (build-redirects.mjs fails if one is missing); it is
 * a literal because Next reads it at build time. It matches the lowercase
 * page too (matching ignores case), which passes straight through.
 */
const BY_PATH = new Map(CASE_REDIRECTS.map((r) => [r.source, r.destination]))

/**
 * JUNK URLS (4 Nov 2026, the live error log). Bots keep requesting old
 * WordPress links with a Google search string glued onto the path, e.g.
 *   /minnesota-recycling/washington-county/yts&q=washington+county+mn&ved=…
 * The catch-all renders them, 404s, and Next then tries to save that 404 to
 * its page cache under the URL as a folder name: "ENAMETOOLONG" in the log,
 * and for the shorter ones a cache file per junk URL on disk. They get a
 * plain 404 here instead, before anything renders.
 *
 * Junk: a path with & = " < > ; or a backslash in it, or any one segment over
 * 150 characters. No real page has either: the longest real segment is 66
 * characters (data/url-map.csv), and query strings are not part of the path.
 */
const JUNK_CHARS = /[&="<>;\\]/
function isJunk(pathname: string): boolean {
  let p = pathname
  try { p = decodeURIComponent(pathname) } catch { return true }
  return JUNK_CHARS.test(p) || p.split('/').some((seg) => seg.length > 150)
}

/**
 * The admin's secret address (security brief, 18 Dec 2026; the rules that
 * block are in next.config.ts adminGate, the why in src/lib/admin-path.ts).
 * Returns null for a request that has nothing to do with the admin.
 *
 * !! PAGES ONLY, NEVER /api/. A proxy that runs on a request with a body
 * (every admin save) makes Next copy that body into a stream for it, and
 * on the live server that copy crashed the whole site process ("Invalid
 * state: Controller is already closed", 18 Dec 2026). The admin API is
 * gated by next.config (no "pass" cookie: 404) and by the endpoints
 * themselves (a wrong "pass": 404), see apiPassOk() in src/lib/admin-path.ts.
 *
 * !! NEVER return a rewrite for a request that must look like a missing
 * page: a proxy rewrite adds an x-middleware-rewrite header a real missing
 * page does not have. Blocked requests just go on WITHOUT the gate header
 * and next.config's rule answers 404, like any other address.
 */
function adminGate(request: NextRequest): NextResponse | null {
  const secret = adminPath()
  if (!secret) return null
  const { pathname } = request.nextUrl
  const isSecret = pathname === `/${secret}` || pathname.startsWith(`/${secret}/`)
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/')
  const sentGate = request.headers.get(ADMIN_GATE_HEADER)
  if (!isSecret && !isAdmin && sentGate === null) return null

  const pass = passValue()
  /* The gate header carries the pass value, not a plain flag: Next runs this
     proxy a second time for the /admin/ a secret address was rewritten to,
     and that second pass must tell its own header from one sent by a
     visitor (dropped). */
  const same = (a: string | null | undefined) =>
    Boolean(pass && a && a.length === pass.length && timingSafeEqual(Buffer.from(a), Buffer.from(pass)))
  const headers = new Headers(request.headers)
  if (!same(sentGate)) headers.delete(ADMIN_GATE_HEADER)

  if (isSecret && pass) {
    headers.set(ADMIN_GATE_HEADER, pass)
    const url = request.nextUrl.clone()
    url.pathname = `/admin${pathname.slice(secret.length + 1) || '/'}`
    const res = NextResponse.rewrite(url, { request: { headers } })
    res.cookies.set(PASS_COOKIE, pass, {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge: PASS_DAYS * 86_400,
      secure: process.env.ADMIN_ALLOW_HTTP !== 'true',
    })
    res.headers.set('x-robots-tag', 'noindex, nofollow')
    res.headers.set('cache-control', 'private, no-store')
    return res
  }
  return NextResponse.next({ request: { headers } })
}

export function proxy(request: NextRequest) {
  const admin = adminGate(request)
  if (admin) return admin
  const { pathname } = request.nextUrl
  if (isJunk(pathname)) {
    return new NextResponse('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex', 'cache-control': 'public, max-age=86400' },
    })
  }
  const to = BY_PATH.get(pathname)
  if (!to) return NextResponse.next()
  const url = request.nextUrl.clone()
  url.pathname = to
  return NextResponse.redirect(url, 301)
}

/*
 * Every page path, for the junk check; not Next's own files, the API, or the
 * WordPress uploads and images, which never reach the catch-all. The case
 * redirect sources stay listed by name too (scripts/build-redirects.mjs
 * checks that each appears here).
 */
export const config = {
  matcher: [
    '/benefits-of-recycling-E-waste/',
    '/((?!_next/|api/|wp-content/|images/|uploads/|favicon\\.ico).*)',
  ],
}
