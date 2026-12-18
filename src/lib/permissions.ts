import type { Role } from '@/lib/auth'

/**
 * WHO MAY DO WHAT in the admin: one table, checked on the SERVER for every
 * /api/admin/ request by src/lib/admin-route.ts (security brief, 18 Dec 2026).
 * The menu hides what a role cannot use, but hiding is not the protection:
 * this is. A path that is not listed here is refused for everybody.
 *
 * read  = GET and HEAD.  write = every other method.
 *
 * Finer rules stay in the endpoints themselves, where the data is:
 *   - a Content writer edits and deletes only their OWN posts, and not once
 *     published (posts/[id]); SEO only on their own posts (seo/[id]); Pages:
 *     save a draft, never publish (pages/doc); Media: upload, not delete;
 *   - a Sales agent sees only the enquiries assigned to them (leads);
 *   - Visitors / Visitor leads also need VISITOR_ADMIN_ROLES or _EMAILS.
 */
const A: Role = 'administrator', T: Role = 'team_lead', E: Role = 'editor', W: Role = 'author', G: Role = 'agent', D: Role = 'ads'
const ALL: Role[] = [A, T, E, W, G, D]

type Rule = { section: string; path: RegExp; read: Role[]; write: Role[] }

export const RULES: Rule[] = [
  { section: 'Sign-in', path: /^\/api\/admin\/session(\/|$)/, read: ALL, write: ALL },
  { section: 'My account', path: /^\/api\/admin\/account(\/|$)/, read: ALL, write: ALL },
  { section: 'Overview', path: /^\/api\/admin\/bootstrap\/?$/, read: ALL, write: [] },
  { section: 'Publish posts', path: /^\/api\/admin\/posts\/\d+\/publish\/?$/, read: [], write: [A, T, E] },
  { section: 'Posts', path: /^\/api\/admin\/posts(\/|$)/, read: [A, T, E, W, D], write: [A, T, E, W] },
  { section: 'Categories', path: /^\/api\/admin\/categories(\/|$)/, read: [A, T, E, W, D], write: [A, T, E] },
  { section: 'Authors', path: /^\/api\/admin\/authors(\/|$)/, read: [A, T, E, W, D], write: [A, T, E] },
  { section: 'Media', path: /^\/api\/admin\/media(\/|$)/, read: [A, T, E, W, D], write: [A, T, E, W] },
  { section: 'SEO and redirects', path: /^\/api\/admin\/seo(\/|$)/, read: [A, T, E, W, D], write: [A, T, E, W] },
  { section: 'Pages', path: /^\/api\/admin\/pages(\/|$)/, read: [A, T, E, W, D], write: [A, T, E, W] },
  { section: 'Locations', path: /^\/api\/admin\/locations(\/|$)/, read: [A, T, E, W, D], write: [A, T, E] },
  { section: 'Enquiries', path: /^\/api\/admin\/leads(\/|$)/, read: [A, T, E, G, D], write: [A, T, E, G, D] },
  { section: 'Enquiries', path: /^\/api\/admin\/visitor-history(\/|$)/, read: [A, T, E, G, D], write: [] },
  { section: 'Enquiries', path: /^\/api\/admin\/maps\/embed(\/|$)/, read: [A, T, E, G, D], write: [] },
  { section: 'Visitor settings', path: /^\/api\/admin\/visitors\/jobs(\/|$)/, read: [A], write: [A] },
  { section: 'Visitors', path: /^\/api\/admin\/(visitors|visitor-leads)(\/|$)/, read: [A, T, E, D], write: [A, T, E, D] },
  { section: 'Subscribers', path: /^\/api\/admin\/subscribers(\/|$)/, read: [A, D], write: [A, D] },
  { section: 'Google & Tracking', path: /^\/api\/admin\/(tracking|maps)(\/|$)/, read: [A, D], write: [A, D] },
  { section: 'Social Links', path: /^\/api\/admin\/settings(\/|$)/, read: [A, T, E, W, D], write: [A] },
  { section: 'People & access', path: /^\/api\/admin\/users(\/|$)/, read: [A], write: [A] },
  { section: 'Activity log', path: /^\/api\/admin\/activity(\/|$)/, read: [A], write: [A] },
]

export function ruleFor(pathname: string): Rule | null {
  return RULES.find((r) => r.path.test(pathname)) ?? null
}

/** May this role make this request? Unknown paths: nobody. */
export function allowed(role: Role, method: string, pathname: string): boolean {
  const rule = ruleFor(pathname)
  if (!rule) return false
  const reading = method === 'GET' || method === 'HEAD'
  return (reading ? rule.read : rule.write).includes(role)
}

/** For the screens: which menu items a role gets. Same table, read the same way. */
export const canOpen = (role: Role, apiPath: string) => allowed(role, 'GET', apiPath)
export const canChange = (role: Role, apiPath: string) => allowed(role, 'POST', apiPath)
