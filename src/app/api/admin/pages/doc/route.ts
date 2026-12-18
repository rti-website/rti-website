import { revalidatePath } from 'next/cache'
import { one, q, tx } from '@/lib/db'
import { guard, json, body } from '@/lib/admin-route'
import type { Role } from '@/lib/auth'
import { applyPatch, diffPatch, type Patch } from '@/lib/content-patch'
import { DOCS, defaultsOf, isDocKey, type DocKey } from '@/content/registry'
import RENDERED from '@/content/rendered-fields.json'
import { isPagePath } from '@/lib/page-scope'
import { scopedKey } from '@/lib/page-content'

/**
 * One document in Admin -> Pages (27 Sep 2026): read it, save a draft,
 * publish, discard, go back to the original, or put an older version back.
 * Administrators and editors. `?key=` rather than a path segment because
 * keys have slashes in them (city/chicago-battery).
 *
 * What is stored is a patch against the code's defaults (see
 * src/lib/content-patch.ts): the editor sends the whole edited document, the
 * server works out what differs, so a field the editor did not touch never
 * gets pinned to today's text.
 *
 * ONE PAGE ONLY (9 Dec 2026): with `&page=/url/` every call works on that
 * page's own edits to the document (the row `<key>@<url>`, see
 * src/lib/page-content.ts). The editor's starting point is then the shared
 * live copy, so the patch holds only what differs on that page. The page
 * title and description (META) are per page already and stay on the shared
 * document.
 */
type Row = {
  key: string; draft: Patch | null; published: Patch
  draft_updated_at: string | null; draft_by: string | null
  published_at: string | null; published_by: string | null
}

/* Saving a draft: also a Content writer ("page text drafts", security brief
   18 Dec 2026). Publishing, discarding, going back: editors and up. */
const DRAFT = { role: ['administrator', 'team_lead', 'editor', 'author'] as Role[] }
const ROLES = { role: ['administrator', 'team_lead', 'editor'] as Role[] }
/** The Ads manager can open a page and its preview, not change it (28 Sep 2026). */
const READ = { role: ['administrator', 'team_lead', 'editor', 'author', 'ads'] as Role[] }
/** A document's patch may not be larger than this (the biggest page is ~60 KB). */
const MAX_BYTES = 400_000

function keyOf(req: Request): DocKey | null {
  const k = new URL(req.url).searchParams.get('key')
  return isDocKey(k) ? k : null
}

/** `undefined` when the page given is not a page URL. */
function pageOf(req: Request): string | null | undefined {
  const p = new URL(req.url).searchParams.get('page')
  if (!p) return null
  return isPagePath(p) ? p : undefined
}

/** The row a request works on: the document, or one page's own edits to it. */
const rowKey = (key: DocKey, page: string | null) => (page ? scopedKey(key, page) : key)

const noMeta = (patch: Patch): Patch =>
  Object.fromEntries(Object.entries(patch).filter(([p]) => p !== 'META' && !p.startsWith('META.')))

/** What one page starts from before its own edits: the shared copy as it is live. */
async function baseOf(key: DocKey, page: string | null): Promise<unknown> {
  const defaults = defaultsOf(key)
  if (!page) return defaults
  const shared = await one<{ published: Patch }>('SELECT published FROM page_content WHERE key = $1', [key])
  return applyPatch(defaults, shared?.published ?? {})
}

async function state(key: DocKey, page: string | null = null) {
  const id = rowKey(key, page)
  const row = await one<Row>(`
    SELECT c.key, c.draft, c.published, c.draft_updated_at, d.name AS draft_by, c.published_at, p.name AS published_by
    FROM page_content c
    LEFT JOIN users d ON d.id = c.draft_updated_by
    LEFT JOIN users p ON p.id = c.published_by
    WHERE c.key = $1`, [id])
  const revisions = await q<{ id: number; published_at: string; by: string | null; edits: number }>(`
    SELECT r.id, r.published_at, u.name AS by, (SELECT count(*)::int FROM jsonb_object_keys(r.content)) AS edits
    FROM page_content_revisions r LEFT JOIN users u ON u.id = r.published_by
    WHERE r.key = $1 ORDER BY r.published_at DESC, r.id DESC LIMIT 30`, [id])
  /* Pages with edits of their own to this document, so the shared editor can
     say where a change will not show, and the page editor where else to look. */
  const own = await q<{ key: string; draft: boolean; edits: number }>(`
    SELECT key, draft IS NOT NULL AS draft, (SELECT count(*)::int FROM jsonb_object_keys(published)) AS edits
    FROM page_content WHERE starts_with(key, $1)`, [`${key}@`])
  const pageEdits = own.filter((r) => r.draft || r.edits > 0)
    .map((r) => ({ page: r.key.slice(key.length + 1), draft: r.draft, edits: r.edits }))
  const defaults = await baseOf(key, page)
  const published = row?.published ?? {}
  const draft = row?.draft ?? null
  const d = DOCS[key] as { title: string; group: string; urls: string[]; note?: string }
  return {
    key, title: d.title, group: d.group, urls: d.urls, note: d.note ?? null,
    /** The page these edits are for, or null for the shared copy every page shows. */
    scope: page,
    pageEdits,
    /** On a page: the shared copy (live), which a field without its own edit follows. */
    defaults,
    /** What the editor starts from: the draft if there is one, else what is live. */
    current: applyPatch(defaults, draft ?? published),
    live: applyPatch(defaults, published),
    hasDraft: draft !== null,
    editsLive: Object.keys(published).length,
    editsDraft: draft ? Object.keys(draft).length : null,
    draftUpdatedAt: row?.draft_updated_at ?? null, draftBy: row?.draft_by ?? null,
    publishedAt: row?.published_at ?? null, publishedBy: row?.published_by ?? null,
    /** Field shapes seen on the page by scripts/check-page-fields.mjs; null = not checked. */
    rendered: (RENDERED as Record<string, string[]>)[key] ?? null,
    revisions,
  }
}

export const GET = guard(async ({ req }) => {
  const key = keyOf(req)
  const page = pageOf(req)
  if (!key || page === undefined) return json({ error: 'No such page' }, 404)
  return json(await state(key, page))
}, READ)

/** Save draft. Body: { data } — the whole edited document. */
export const PUT = guard(async ({ req, user }) => {
  const key = keyOf(req)
  const page = pageOf(req)
  if (!key || page === undefined) return json({ error: 'No such page' }, 404)
  if (key === 'page-sections' && !page) return json({ error: 'Choose the page the sections are for.' }, 400)
  const { data } = await body<{ data: unknown }>(req)
  if (!data || typeof data !== 'object') return json({ error: 'Nothing to save' }, 400)
  const diff = diffPatch(await baseOf(key, page), data)
  const patch = page ? noMeta(diff) : diff
  const text = JSON.stringify(patch)
  if (text.length > MAX_BYTES) return json({ error: 'That is more text than a page can take. Split it up or shorten it.' }, 400)
  await one(`
    INSERT INTO page_content (key, draft, draft_updated_at, draft_updated_by) VALUES ($1, $2::jsonb, now(), $3)
    ON CONFLICT (key) DO UPDATE SET draft = EXCLUDED.draft, draft_updated_at = now(), draft_updated_by = EXCLUDED.draft_updated_by
    RETURNING key`, [rowKey(key, page), text, user.id])
  return json(await state(key, page))
}, DRAFT)

/**
 * Body: { action }
 *   publish   the draft goes live (a revision is kept), the site is revalidated
 *   discard   throw the draft away; the live copy is untouched
 *   original  start a draft that is the code's copy (publish to apply);
 *             on one page: a draft with none of that page's own edits
 *   restore   start a draft from an older published version: { revision }
 */
export const POST = guard(async ({ req, user }) => {
  const key = keyOf(req)
  const page = pageOf(req)
  if (!key || page === undefined) return json({ error: 'No such page' }, 404)
  if (key === 'page-sections' && !page) return json({ error: 'Choose the page the sections are for.' }, 400)
  const id = rowKey(key, page)
  const { action, revision } = await body<{ action: string; revision: number }>(req)

  if (action === 'publish') {
    const done = await tx(async (run) => {
      const [row] = await run<{ draft: Patch | null }>('SELECT draft FROM page_content WHERE key = $1 FOR UPDATE', [id])
      if (!row?.draft) return false
      await run(`UPDATE page_content SET published = draft, draft = NULL, published_at = now(), published_by = $2,
                   draft_updated_at = NULL, draft_updated_by = NULL WHERE key = $1`, [id, user.id])
      await run('INSERT INTO page_content_revisions (key, content, published_by) VALUES ($1, $2::jsonb, $3)',
        [id, JSON.stringify(row.draft), user.id])
      return true
    })
    if (!done) return json({ error: 'There is no draft to publish. Save your changes first.' }, 400)
    /*
     * Every page, not just this one: a document can show on many pages (the
     * footer, the facilities, the service cards on the homepage), and a
     * missed page would keep the old copy until the next deploy. Pages are
     * rebuilt one by one as they are next visited, so this costs nothing up
     * front. Same as saving the tracking settings.
     */
    revalidatePath('/', 'layout')
    return json(await state(key, page))
  }

  if (action === 'discard') {
    await one('UPDATE page_content SET draft = NULL, draft_updated_at = NULL, draft_updated_by = NULL WHERE key = $1 RETURNING key', [id])
    return json(await state(key, page))
  }

  if (action === 'original' || action === 'restore') {
    let patch: Patch = {}
    if (action === 'restore') {
      const rev = await one<{ content: Patch }>('SELECT content FROM page_content_revisions WHERE id = $1 AND key = $2', [Number(revision), id])
      if (!rev) return json({ error: 'That version no longer exists.' }, 404)
      patch = rev.content
    }
    await one(`
      INSERT INTO page_content (key, draft, draft_updated_at, draft_updated_by) VALUES ($1, $2::jsonb, now(), $3)
      ON CONFLICT (key) DO UPDATE SET draft = EXCLUDED.draft, draft_updated_at = now(), draft_updated_by = EXCLUDED.draft_updated_by
      RETURNING key`, [id, JSON.stringify(patch), user.id])
    return json(await state(key, page))
  }

  return json({ error: 'Unknown action' }, 400)
}, ROLES)
