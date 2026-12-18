import { q } from '@/lib/db'
import { guard, json } from '@/lib/admin-route'
import { securityAlerts } from '@/lib/activity'

/**
 * Admin -> Activity log (administrators only; src/lib/permissions.ts).
 *   ?kind=security|change  the two tabs
 *   ?user=<id>  ?q=<text>  ?from=YYYY-MM-DD  ?to=YYYY-MM-DD  the filters
 *   ?before=<id>           the next page (100 lines a page)
 */
const PAGE = 100

export const GET = guard(async ({ req }) => {
  const p = new URL(req.url).searchParams
  const kind = p.get('kind') === 'change' ? 'change' : 'security'
  const where: string[] = ['kind = $1']
  const args: unknown[] = [kind]
  const add = (sql: string, v: unknown) => { args.push(v); where.push(sql.replace('?', `$${args.length}`)) }

  const user = p.get('user')
  if (user === 'none') where.push('user_id IS NULL')
  else if (user && /^\d+$/.test(user)) add('user_id = ?', Number(user))
  const text = (p.get('q') ?? '').trim()
  if (text) add(`(action || ' ' || coalesce(user_name, '') || ' ' || coalesce(target, '') || ' ' || coalesce(ip, '') || ' ' || coalesce(details::text, '')) ILIKE ?`,
    `%${text.replace(/[%_\\]/g, (c) => `\\${c}`)}%`)
  const from = p.get('from')
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) add('at >= ?::date', from)
  const to = p.get('to')
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) add(`at < ?::date + interval '1 day'`, to)
  const before = p.get('before')
  if (before && /^\d+$/.test(before)) add('id < ?', Number(before))

  const rows = await q(`
    SELECT id, at, action, user_id, user_name, target, details, ip, browser
      FROM activity_log WHERE ${where.join(' AND ')}
     ORDER BY id DESC LIMIT ${PAGE + 1}`, args)
  const people = await q(`SELECT DISTINCT u.id, u.name FROM activity_log a JOIN users u ON u.id = a.user_id ORDER BY u.name`)
  return json({
    rows: rows.slice(0, PAGE),
    more: rows.length > PAGE,
    people,
    alerts: await securityAlerts(),
  })
})
