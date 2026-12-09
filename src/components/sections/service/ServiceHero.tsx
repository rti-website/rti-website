import Link from 'next/link'
import { Box, Section } from '@/components/design/Frame'
import { Btn } from '@/components/ui/Bits'
import { InteriorHeroArt, type HeroFill, type HeroTone, type HeroWashes } from '@/components/ui/InteriorHeroArt'
import { HeroPanels } from '@/components/ui/HeroPanels'
import { inline, plain } from '@/components/ui/Inline'

export type Crumb = { label: string; href: string | null }

/**
 * Service detail hero — Figma 6142:2050. 1920x470 on #0b1f3a.
 *
 * Same art as /services/ — see InteriorHeroArt — but the content is one
 * auto-layout column at x319 y113, gap 20: breadcrumb, H1, lead, then the
 * Schedule a Pickup and Get a Quote buttons side by side with a 12px gap.
 *
 * THE LOCATION PICKER IS GONE (30 Sep 2026). Asim: remove "Select Your
 * Location" from every page and put Schedule a Pickup in its place; the
 * site's calls to action are Schedule a Pickup and Get a Quote, nothing else.
 * `pickerOptions` and `pickerPlaceholder` are still accepted so nothing that
 * passes them breaks, and are ignored.
 *
 * Written generic because every other service page uses this same frame, and
 * /industries/ uses it too with the button row omitted.
 *
 * MOBILE — Figma 6638:10136 in file BVtf2AOuUOcYbiMIlcKmbC (frame 6638:8236).
 * 390x360 on the same navy: one centred column, px20, H1 28/1.18 and lead
 * 15/1.5 both centred, then the picker over the button — full width, 12 apart,
 * not side by side. As on /services/, the frame carries NO breadcrumb, so it
 * is hidden rather than removed and the crumb links stay in the DOM.
 */
export function ServiceHero({
  crumbs, h1, h1OneLine, lead, pickupCta, cta, ctaFill = 'colored', secondaryCta, note, centerY = false, label, image, imageFill, washes, tone, panels, top = 140, size,
}: {
  crumbs: Crumb[]
  /**
   * Plain text. A `\n` marks a forced line break — Asim, 23 Sep 2026, on
   * /sustainability/: "move the environmental to 2nd line of heading". Each
   * break renders as a space then <br />, so the heading's text (what a
   * crawler and a screen reader get) still reads as one sentence with a
   * space in it. No other page uses it.
   */
  h1: string
  /** One line at lg, past the 946 column if need be (30 Sep 2026, On-Site & Off-Site Shredding). */
  h1OneLine?: boolean
  /**
   * A string, or two spans for a lead the phone frame shortens — the location
   * pages hand in `<><span className="lg:hidden">…</span><span className="max-lg:hidden">…</span></>`
   * so both wordings ship from one DOM. Everything else passes a string.
   */
  lead: React.ReactNode
  /* A `\n` in a string lead is a desktop line break, as in `h1` but switched
     off below lg: Why Choose Us breaks after "operating history," because
     Asim asked for exactly that split, which balancing alone does not pick. */
  /** This page's own hero photograph; the shared one when omitted. */
  image?: string
  /** Draw `image` as a raw Figma image fill — see HeroFill in InteriorHeroArt. */
  imageFill?: HeroFill
  /** Photos side by side instead of `image` — see HeroPanels (Why Choose Us, 2 Oct 2026). */
  panels?: { src: string }[]
  /** The washes' position, when the frame moves them — see HeroWashes. */
  washes?: HeroWashes
  /** Which washes the frame draws — see HeroTone. The 28 Sep 2026 heroes are 'deep'. */
  tone?: HeroTone
  /**
   * The picker and button are optional: the service detail frames carry them,
   * the Industries frame (6246:1012) does not. Omit both and the hero is just
   * breadcrumb, headline and lead.
   */
  /** Ignored since 30 Sep 2026 (see above). */
  pickerPlaceholder?: string
  /** Ignored since 30 Sep 2026 (see above). */
  pickerOptions?: string[]
  /** "Schedule a Pickup", drawn first, where the location picker was. */
  pickupCta?: { label: string; href: string }
  cta?: { label: string; href: string; external?: boolean }
  /** A line under the buttons (the mail-in kit tip on the service pages, 6 Oct 2026). */
  note?: React.ReactNode
  /** `cta`'s fill: teal (default), or white with teal text (Wisconsin, 6744:8394, 5 Oct 2026). */
  ctaFill?: 'colored' | 'whiteFill'
  /** A second, outlined button after `cta` (state landing pages, 24 Sep 2026). */
  secondaryCta?: { label: string; href: string; external?: boolean }
  label?: string
  /**
   * 140 under the header on a fixed canvas page. The location pages
   * (24 Sep 2026) lay out in flow and put the hero in its own 470 tall box,
   * so they pass 0.
   */
  top?: number
  /**
   * 'large' — the redrawn Locations hero (6472:3919 / 6747:2569, 25 Sep 2026),
   * the same block the Chicago page draws: H1 at 70/84.7 with -2.03 tracking,
   * the lead at 20/30.03 in a 504 column, the block at y139 (crumbs, 21, H1,
   * 8, lead). On the phone the band is 276 tall with the H1 at 32/1.2 and the
   * lead at 15/1.5 in 273, 10 apart. Every other page leaves it unset.
   */
  size?: 'large'
  /**
   * Centre the text block in the 470 band, the same space above and below
   * (Asim, 6 Oct 2026, the service pages). Desktop only; the phone band is
   * already a centred flex column.
   */
  centerY?: boolean
}) {
  const large = size === 'large'
  return (
    <Section
      top={top} height={470} label={label}
      className={`flex flex-col justify-center bg-navy px-[20px] lg:block lg:p-0 ${large ? 'py-[40px] max-lg:min-h-[276px]' : 'py-[48px] max-lg:min-h-[360px]'}`}
    >
      {/*
        See the same wrapper in ServicesHero: InteriorHeroArt still builds its
        photo and washes from plain `Box`es with no `fill`, which collapse to
        zero height below lg and take the picture with them. Forced on from
        here — `!` because `.design-box { position: relative }` is unlayered in
        globals.css and outranks any utility, `lg:contents` so the board still
        resolves each Box against the Section. Delete once that file takes
        `fill`; it is a no-op then.
      */}
      <div className="max-lg:absolute max-lg:inset-0 max-lg:[&_.design-box]:absolute! max-lg:[&_.design-box]:inset-0! lg:contents">
        {panels?.length
          ? <HeroPanels images={panels} />
          : <InteriorHeroArt src={image} fill={imageFill} washes={washes} tone={tone} />}
      </div>

      {/* Content column — 6199:4945 at x319 y113, w946, gap 20; 6638:10147..
          on the phone, where the column is centred and the crumbs are gone. */}
      <Box x={319} y={large ? 139 : centerY ? 235 : 113} w={946} className={`flex flex-col items-start max-lg:items-center ${centerY && !large ? 'lg:-translate-y-1/2' : ''} ${large ? 'gap-[10px] lg:gap-0' : 'gap-[20px]'}`}>
        <nav aria-label="Breadcrumb" className={`max-lg:hidden ${large ? 'lg:mb-[21px] lg:pl-[3px]' : ''}`}>
          <ol className="flex items-center gap-[13px] font-roboto text-[11.011px] font-bold uppercase leading-[16.517px] tracking-[0.8909px]">
            {crumbs.map((c, i) => (
              <li key={c.label} className="flex items-center gap-[13px]">
                {i > 0 && <span aria-hidden="true" className="text-white/50">/</span>}
                {c.href
                  ? <Link href={c.href} className="text-white/50 hover:text-white">{plain(c.label)}</Link>
                  : <span aria-current="page" className="text-white">{inline(c.label)}</span>}
              </li>
            ))}
          </ol>
        </nav>

        <h1 className={`w-full text-balance text-center font-sans font-semibold text-white lg:w-auto lg:text-left ${h1OneLine ? 'lg:whitespace-nowrap ' : ''}${large
          ? 'text-[32px] leading-[1.2] lg:mb-[8px] lg:text-[70px] lg:leading-[84.7px] lg:tracking-[-2.03px]'
          : 'text-[28px] leading-[1.18] lg:text-[60px] lg:leading-[70px] lg:tracking-[-1.5px]'}`}>
          {h1.includes('\n')
            ? h1.split('\n').map((line, i, all) => (
              <span key={i}>{inline(line)}{i < all.length - 1 && <>{' '}<br /></>}</span>
            ))
            : h1}
        </h1>

        {/* `text-balance` — Asim, 24 Sep 2026: the lead as two lines of about
            equal length under the H1 on every page ("keep till history in one
            line, after that move it to 2nd line so both the lines look equal"),
            rather than a full first line and a short second one. The browser
            evens the lines out itself, so no page needs a hand-placed break.
            A lead of more than about 200 characters needs three lines at the
            column's 946, so it gets 1100 (to x1419) and fits in two; nothing
            that long can collapse to one line at that width. The two longest
            (Hard Drive Destruction, the Wisconsin electronics ad page) still
            need three, balanced. */}
        <p className={large
          ? 'w-full max-w-[273px] text-center font-roboto text-[15px] leading-[1.5] text-white/70 lg:w-[504px] lg:max-w-none lg:text-left lg:text-[20px] lg:leading-[30.031px]'
          : `w-full text-center font-roboto text-[15px] leading-[1.5] text-white/70 lg:text-left lg:text-[18px] lg:leading-[27px] lg:text-balance ${typeof lead === 'string' && lead.length > 200 ? 'lg:w-[1100px] lg:max-w-none' : 'lg:w-auto'}`}>
          {typeof lead === 'string' && lead.includes('\n')
            ? lead.split('\n').map((line, i, all) => (
              <span key={i}>{inline(line)}{i < all.length - 1 && <>{' '}<br className="max-lg:hidden" /></>}</span>
            ))
            : lead}
        </p>

        {(cta || pickupCta) && (
          <div className="flex w-full flex-col gap-[12px] lg:w-auto lg:flex-row lg:items-start">
            {pickupCta && (
              /* Outlined white on the navy, where the picker's glass field was. */
              <Btn
                href={pickupCta.href}
                variant="white"
                className="border border-white/60 max-lg:w-full max-lg:justify-center"
              >
                {plain(pickupCta.label)}
              </Btn>
            )}
            {cta && (
              <Btn
                href={cta.href}
                variant={ctaFill}
                external={cta.external}
                className={`max-lg:w-full max-lg:justify-center ${ctaFill === 'whiteFill' ? 'border border-white backdrop-blur-[4px]' : ''}`}
              >
                {plain(cta.label)}
              </Btn>
            )}
            {secondaryCta && (
              /* Outlined white on the navy hero, beside the teal primary. */
              <Btn
                href={secondaryCta.href}
                variant="white"
                external={secondaryCta.external}
                className="border border-white/60 max-lg:w-full max-lg:justify-center"
              >
                {plain(secondaryCta.label)}
              </Btn>
            )}
          </div>
        )}
        {note}
      </Box>
    </Section>
  )
}
