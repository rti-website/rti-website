import Link from 'next/link'
import type { ReactNode } from 'react'
import { outboundRel } from '@/lib/urls'
import { hasMarks, plain as stripMarks, segments } from '@/lib/inline-marks'

/**
 * Links and bold inside a line of page copy (Admin -> Pages, 9 Dec 2026,
 * management: "the content writer wants to add internal links on text").
 *
 * The editor's Link button writes `[words](/page-url/)` into a field, the
 * same Markdown the location pages already use; **words** is bold (see
 * src/lib/inline-marks.ts). Every place the site prints a line of copy goes
 * through inline(), so a link added in the admin shows as a link wherever
 * that field appears. A line with neither mark is returned exactly as it
 * was, so a page is the same HTML until someone adds a link (checked on
 * 9 Dec 2026: all 250 prerendered pages identical before and after).
 *
 * No 'use client' and no hooks: server and client components both call it.
 * Links take the colour of the text they sit in, underlined. Lines inside a
 * link or a button are left alone (a link in a link is not valid HTML).
 *
 *   /page/        a link on this site (next/link), followed
 *   #section      a jump on the same page; tel: and mailto: as written
 *   https://…     a new tab; nofollow unless it is recycletechnologies.com
 */
const CLS = 'underline underline-offset-2 decoration-1 hover:opacity-80'

export function inline<T>(text: T): T | ReactNode {
  if (typeof text !== 'string' || !hasMarks(text)) return text
  const segs = segments(text)
  if (segs.length === 1 && segs[0]!.kind === 'text') return text
  return segs.map((s, i) => {
    if (s.kind === 'text') return s.text
    if (s.kind === 'bold') return <strong key={i}>{s.text}</strong>
    const t = s.to
    if (t.kind === 'page') return <Link key={i} href={t.href} className={CLS}>{s.text}</Link>
    if (t.kind === 'here') return <a key={i} href={t.href} className={CLS}>{s.text}</a>
    if (t.kind === 'away') return <a key={i} href={t.href} target="_blank" rel={outboundRel(t.href)} className={CLS}>{s.text}</a>
    return s.text
  })
}

/**
 * The words without the marks, where a link cannot go: inside another link
 * or a button, and in alt text, titles and aria labels. A writer's link in
 * such a field shows as its words, never as [brackets](/and-a-url/).
 */
export function plain<T>(text: T): T {
  return (typeof text === 'string' && hasMarks(text) ? stripMarks(text) : text) as T
}
