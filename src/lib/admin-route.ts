import 'server-only'
import { NextResponse } from 'next/server'
import { currentUser, type AdminUser } from '@/lib/auth'
import { allowed } from '@/lib/permissions'
import { apiNotFound, apiPassOk } from '@/lib/admin-path'
import { ACTIONS, logActivity } from '@/lib/activity'

/**
 * The wrapper every admin endpoint goes through.
 *
 * ! THESE ROUTES ARE DYNAMIC, AND THAT IS THE POINT. CLAUDE.md's "zero dynamic
 * routes" check is about PAGES — content Google has to see. A route handler is
 * not wrapped by app/layout.tsx, so `dynamic = 'error'` never applies to it, and
 * the admin can read cookies without loosening anything on the public site. The
 * build will list these under ƒ; that is expected and is the only such entry.
 *
 * Auth is checked here rather than in a proxy so there is exactly one place to
 * get it wrong — and so an endpoint that forgets to use this helper is obvious
 * in review. In order: same site (CSRF), signed in (12-hour idle limit), no
 * temporary password left to change, the role table (src/lib/permissions.ts),
 * the endpoint's own role list. Every change that works is written to the
 * activity log (src/lib/activity.ts).
 */
export type Handler = (ctx: { user: AdminUser; req: Request }) => Promise<Response>

/**
 * Requests from other sites (CSRF, security brief 18 Dec 2026). The session
 * cookie is SameSite=Lax already, so another site cannot POST with it; this
 * is the second lock: every request that changes something must say it comes
 * from this same site (the Origin header, or Referer when a browser leaves
 * Origin out). A browser always sends one of them on a fetch() write.
 */
export function sameOrigin(req: Request): boolean {
  const fetchSite = req.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false
  // Host names only: nginx passes Host without the port ($host).
  const host = (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? '').toLowerCase().replace(/:\d+$/, '')
  const from = req.headers.get('origin') ?? req.headers.get('referer')
  if (!from || !host) return false
  try { return new URL(from).hostname.toLowerCase() === host } catch { return false }
}

const READ_METHODS = new Set(['GET', 'HEAD'])

/** The admin paths allowed while a temporary or weak password is still in use. */
const WHILE_CHANGING = /^\/api\/admin\/(session|account\/password)(\/|$)/

/** Field names never written to the activity log, even as names. */
const SECRET_FIELD = /pass|code|secret|token|otp/i

export function guard(handler: Handler, opts: { role?: AdminUser['role'][] } = {}) {
  return async (req: Request): Promise<Response> => {
    if (!apiPassOk(req)) return apiNotFound()
    const path = new URL(req.url).pathname
    const writing = !READ_METHODS.has(req.method)
    if (writing && !sameOrigin(req)) {
      return NextResponse.json({ error: 'That request did not come from the admin.' }, { status: 403 })
    }
    let user: AdminUser | null = null
    try {
      user = await currentUser()
    } catch (err) {
      // A missing DATABASE_URL or secret is a setup problem, not a 401 — saying
      // so saves an hour of "why does login not work".
      return NextResponse.json({ error: (err as Error).message, setup: true }, { status: 500 })
    }
    if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

    /* A temporary password, or one that breaks the rule: nothing works until
       a new one is saved (the screen shows the box that cannot be closed). */
    if (user.mustChange && !WHILE_CHANGING.test(path)) {
      return NextResponse.json({ error: 'Choose a new password first.', mustChange: true,
        user: { name: user.name, email: user.email } }, { status: 403 })
    }
    /* The one table of who may do what (src/lib/permissions.ts). */
    if (!allowed(user.role, req.method, path)) {
      return NextResponse.json({ error: writing ? 'Your account can look at this but not change it.' : 'Your account cannot do that' }, { status: 403 })
    }
    if (opts.role && !opts.role.includes(user.role)) {
      return NextResponse.json({ error: 'Your account cannot do that' }, { status: 403 })
    }

    /* For the activity log: the field NAMES of a JSON change, never values. */
    let fields: string[] | null = null
    let action: string | null = null
    if (writing && (req.headers.get('content-type') ?? '').includes('application/json')) {
      try {
        const b = await req.clone().json() as Record<string, unknown>
        if (b && typeof b === 'object' && !Array.isArray(b)) {
          fields = Object.keys(b).filter((k) => !SECRET_FIELD.test(k) && k !== 'action')
          if (typeof b.action === 'string') action = b.action.slice(0, 40)
          /* Pages send the whole document as { data }: name its top-level parts. */
          if (b.data && typeof b.data === 'object' && !Array.isArray(b.data)) {
            fields = [...fields.filter((f) => f !== 'data'), ...Object.keys(b.data as object).slice(0, 30).map((k) => `data.${k}`)]
          }
        }
      } catch { /* not JSON after all */ }
    }

    let res: Response
    try {
      res = await handler({ user, req })
    } catch (err) {
      console.error('[admin]', err)
      return NextResponse.json({ error: (err as Error).message ?? 'Something went wrong' }, { status: 500 })
    }
    if (writing && res.status < 400) await logChange(user, req, path, fields, action)
    return res
  }
}

/* Endpoints that write their own, more exact security lines. */
const LOGS_ITSELF = /^\/api\/admin\/(session|account|users|activity)(\/|$)/
const SETTINGS = /^\/api\/admin\/(settings|tracking|maps|visitors\/jobs)(\/|$)/

const SECTION_NAMES: [RegExp, string][] = [
  [/^posts\/\d+\/publish/, 'post'], [/^posts/, 'post'], [/^pages\/doc/, 'page'], [/^pages/, 'page'],
  [/^media/, 'media'], [/^seo/, 'SEO'], [/^categories/, 'category'], [/^authors/, 'author'],
  [/^locations/, 'location page'], [/^leads/, 'enquiry'], [/^visitor-leads/, 'visitor lead'],
  [/^visitors/, 'visitor'], [/^subscribers/, 'subscriber'], [/^tracking/, 'Google & Tracking'],
  [/^maps/, 'maps key'], [/^settings/, 'social links'],
]
const VERB: Record<string, string> = { POST: 'Added', PUT: 'Changed', PATCH: 'Changed', DELETE: 'Deleted' }

async function logChange(user: AdminUser, req: Request, path: string, fields: string[] | null, action: string | null) {
  if (LOGS_ITSELF.test(path)) return
  const rest = path.replace(/^\/api\/admin\//, '').replace(/\/$/, '')
  const what = SECTION_NAMES.find(([re]) => re.test(rest))?.[1] ?? rest.split('/')[0] ?? rest
  const url = new URL(req.url)
  const id = rest.split('/').find((p) => /^\d+$/.test(p))
  const target = [id ? `#${id}` : null, url.searchParams.get('key'), url.searchParams.get('page')]
    .filter(Boolean).join(' ') || null
  const verb = action ? action.charAt(0).toUpperCase() + action.slice(1) : VERB[req.method] ?? req.method
  await logActivity({
    kind: SETTINGS.test(path) ? 'security' : 'change',
    action: SETTINGS.test(path) ? `${ACTIONS.settings}: ${what}` : `${verb} ${what}`,
    who: { id: user.id, name: user.name },
    target,
    details: fields && fields.length ? { fields } : null,
    req,
  })
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status })

/** Reads a JSON body, returning {} rather than throwing on an empty one. */
export async function body<T>(req: Request): Promise<Partial<T>> {
  try { return (await req.json()) as Partial<T> } catch { return {} }
}
