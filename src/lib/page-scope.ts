import 'server-only'
import { cache } from 'react'

/**
 * Which page is being rendered, for edits made to one page only
 * (Admin -> Pages, 9 Dec 2026, management: "if the content writer changes
 * something on one page, like the home page certifications, it changes only
 * in that place, not on every page that shows that section").
 *
 * Every page route calls setPagePath('<its url>') as the first thing it does
 * (dynamic routes right after their params are read), and content() in
 * src/lib/page-content.ts reads pagePath() to lay that page's own edits over
 * the shared copy. React's cache() gives each render its own store, so one
 * page's path never leaks into another's, at build or on a revalidation.
 *
 * First call wins: /quote-by-location/ renders the /quote/ page component,
 * and that component's own call must not move it to /quote/.
 *
 * Outside a render (a route handler, a script) there is no store and
 * pagePath() is null: the shared copy, as before.
 */
const store = cache((): { path: string | null } => ({ path: null }))

export function setPagePath(url: string): void {
  try {
    const s = store()
    if (s.path === null) s.path = url
  } catch { /* not in a render */ }
}

export function pagePath(): string | null {
  try {
    return store().path
  } catch {
    return null
  }
}

/** A page URL as the admin and the site write it: /a/b/, no host, no query. */
export function isPagePath(v: unknown): v is string {
  return typeof v === 'string' && v.length <= 300 && /^\/(?:[A-Za-z0-9._~-]+\/)*$/.test(v)
}
