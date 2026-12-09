/**
 * The two marks a line of page copy may carry (Admin -> Pages, 9 Dec 2026):
 *
 *   [words](/page-url/)   a link
 *   **words**             bold
 *
 * The same Markdown the location pages already use. Plain functions, no
 * React, so the site (src/components/ui/Inline.tsx), the admin editor and the
 * tests share one reading of a line.
 */
export const MARK = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+?)\*\*/g

export type Seg =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'link'; text: string; to: Target; raw: string; start: number; end: number }

export type Target =
  | { kind: 'page'; href: string }       // on this site
  | { kind: 'here'; href: string }       // #section, tel:, mailto:
  | { kind: 'away'; href: string }       // another site, new tab
  | { kind: 'bad' }                       // not a link (javascript:, a typo)

const OWN = /^https?:\/\/(?:www\.)?recycletechnologies\.com(?=[/?#]|$)/i

export function hasMarks(text: string): boolean {
  return text.includes('](') || text.includes('**')
}

/** Where a link's target goes. Site paths get the site's trailing slash. */
export function target(to: string): Target {
  const own = to.trim().replace(OWN, '') || '/'
  if (own.startsWith('/') && !own.startsWith('//')) {
    const cut = own.search(/[?#]/)
    const p = cut < 0 ? own : own.slice(0, cut)
    const rest = cut < 0 ? '' : own.slice(cut)
    const slashed = p === '/' || /\.[a-z0-9]{2,5}$/i.test(p) ? p : p.replace(/\/*$/, '/')
    return { kind: 'page', href: slashed + rest }
  }
  if (own.startsWith('#') || /^(?:tel|mailto):/i.test(own)) return { kind: 'here', href: own }
  if (/^https?:\/\/[^/\s]+/i.test(own)) return { kind: 'away', href: own }
  return { kind: 'bad' }
}

export function segments(text: string): Seg[] {
  const out: Seg[] = []
  let last = 0
  for (const m of text.matchAll(MARK)) {
    const at = m.index
    if (at > last) out.push({ kind: 'text', text: text.slice(last, at) })
    if (m[3] !== undefined) out.push({ kind: 'bold', text: m[3] })
    else out.push({ kind: 'link', text: m[1]!, to: target(m[2]!), raw: m[2]!, start: at, end: at + m[0].length })
    last = at + m[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

/** The words without the marks, for alt text, aria labels, titles and search. */
export function plain(text: string): string {
  return hasMarks(text) ? text.replace(MARK, (_m, w?: string, _t?: string, b?: string) => w ?? b ?? '') : text
}

/** The links in a line, with where each one sits, for the editor. */
export function linksIn(text: string): Extract<Seg, { kind: 'link' }>[] {
  return segments(text).filter((s): s is Extract<Seg, { kind: 'link' }> => s.kind === 'link')
}

/** A link written the way inline() reads it. Brackets in the words would end it early, so they become parentheses. */
export function linkMark(words: string, to: string): string {
  return `[${words.replace(/\[/g, '(').replace(/\]/g, ')').replace(/\n/g, ' ')}](${to.trim()})`
}
