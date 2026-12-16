import { Btn } from '@/components/ui/Bits'
import { inline, plain } from '@/components/ui/Inline'
import { target } from '@/lib/inline-marks'
import type { AddedSection } from '@/lib/content-patch'

/**
 * The sections a content writer adds to a page in Admin -> Pages (16 Dec
 * 2026): headings and paragraphs, a picture, a picture beside text, a call to
 * action. <Main> (./Main.tsx) puts each group of them where the writer chose;
 * this draws them in the site's own type and spacing (the county pages'
 * text sections: 32px headings, 16px Roboto, the 1282 content row).
 *
 * Body text: a blank line starts a new paragraph, a line starting "- " is a
 * bullet, and [words](/page/) and **words** work as in every other field.
 */
const H2 = 'font-sans text-[21px] font-semibold leading-[1.3] text-[#132119] lg:text-[32px] lg:leading-[normal]'
const P = 'font-roboto text-[14px] leading-[1.6] text-[#474747] lg:text-[16px] lg:leading-[1.65]'
const ROW = 'mx-auto w-full max-w-[640px] lg:max-w-none lg:w-[1282px]'
const TONE: Record<string, { band: string; h: string; p: string }> = {
  white: { band: 'bg-white', h: '', p: '' },
  grey: { band: 'bg-[#f7f8f8]', h: '', p: '' },
  green: { band: 'bg-brand', h: '!text-white', p: '!text-white/90' },
}

/** An address a picture may come from: this site, or https. */
export function safeImage(src: string): string | null {
  const s = src.trim()
  if (/^\/(?!\/)[^\s"'<>]*$/.test(s) || /^https:\/\/[^\s"'<>]+$/i.test(s)) return s
  return null
}

/** Is there anything to show? A section left empty in the editor is skipped. */
export function hasContent(s: AddedSection): boolean {
  if (s.kind === 'image') return !!safeImage(s.image)
  return !!(s.heading.trim() || s.body.trim() || (s.kind === 'imageText' && safeImage(s.image)))
}

export function AddedSectionView({ s }: { s: AddedSection }) {
  const tone = TONE[s.tone] ?? TONE.white!
  const img = safeImage(s.image)
  return (
    <section data-added-section={s.id || undefined} className={`${tone.band} px-[20px] py-[40px] lg:px-0 lg:py-[70px]`}>
      {s.kind === 'image' ? (
        <figure className={`${ROW} flex flex-col gap-[10px]`}>
          {s.heading.trim() && <h2 className={`${H2} ${tone.h} mb-[8px]`}>{inline(s.heading)}</h2>}
          {img && <Picture src={img} alt={s.alt} className="w-full rounded-[12px] lg:rounded-[16px]" />}
          {s.caption.trim() && <figcaption className={`${P} ${tone.p} text-center !text-[13px] lg:!text-[14px]`}>{inline(s.caption)}</figcaption>}
        </figure>
      ) : s.kind === 'imageText' ? (
        <div className={`${ROW} flex flex-col gap-[24px] lg:flex-row lg:items-center lg:gap-[56px] ${s.side === 'left' ? '' : 'lg:flex-row-reverse'}`}>
          {img && <Picture src={img} alt={s.alt} className="w-full rounded-[12px] lg:w-[613px] lg:shrink-0 lg:rounded-[16px]" />}
          <div className="flex min-w-0 flex-1 flex-col gap-[16px] lg:gap-[18px]">
            {s.heading.trim() && <h2 className={`${H2} ${tone.h}`}>{inline(s.heading)}</h2>}
            <Body text={s.body} tone={tone.p} />
            <Button s={s} />
          </div>
        </div>
      ) : s.kind === 'cta' ? (
        <div className={`${ROW} flex flex-col items-center gap-[16px] text-center lg:gap-[20px]`}>
          {s.heading.trim() && <h2 className={`${H2} ${tone.h}`}>{inline(s.heading)}</h2>}
          <Body text={s.body} tone={tone.p} center />
          <Button s={s} />
        </div>
      ) : (
        <div className={`${ROW} flex flex-col gap-[16px] lg:gap-[18px]`}>
          {s.heading.trim() && <h2 className={`${H2} ${tone.h}`}>{inline(s.heading)}</h2>}
          <Body text={s.body} tone={tone.p} />
          <Button s={s} />
        </div>
      )}
    </section>
  )
}

/** Writers' pictures come from the media library at any size, so a plain img (sized by its row). */
function Picture({ src, alt, className }: { src: string; alt: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={plain(alt)} loading="lazy" decoding="async" className={`h-auto ${className}`} />
}

/** Paragraphs and bullet lists from the body field. */
function Body({ text, tone, center = false }: { text: string; tone: string; center?: boolean }) {
  const paras = text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  if (!paras.length) return null
  return (
    <>
      {paras.map((p, i) => {
        const lines = p.split('\n').map((l) => l.trim()).filter(Boolean)
        if (lines.every((l) => /^[-*•]\s+/.test(l))) {
          return (
            <ul key={i} className={`${P} ${tone} flex list-disc flex-col gap-[6px] pl-[22px] ${center ? 'text-left' : ''}`}>
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^[-*•]\s+/, ''))}</li>)}
            </ul>
          )
        }
        return (
          <p key={i} className={`${P} ${tone} ${center ? 'lg:max-w-[830px]' : ''}`}>
            {lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}
          </p>
        )
      })}
    </>
  )
}

function Button({ s }: { s: AddedSection }) {
  const label = s.button.trim()
  const t = s.href.trim() ? target(s.href) : null
  if (!label || !t || t.kind === 'bad') return null
  return (
    <div>
      <Btn href={t.href} external={t.kind === 'away'} variant={s.tone === 'green' ? 'whiteFill' : 'colored'} wrap>{plain(label)}</Btn>
    </div>
  )
}
