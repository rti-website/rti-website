import { Box, Section } from '@/components/design/Frame'
import { Eyebrow } from '@/components/ui/Bits'
import { ContactForm, type FormVariant } from '@/components/client/ContactForm'
import { dropoffSites } from '@/lib/dropoff-sites'
import { MAIL_IN } from '@/lib/nav'
import { content } from '@/lib/page-content'
import { InfoRow } from '@/components/ui/Glyph'
import Image from 'next/image'
import { QuoteChangeButton } from '@/components/client/QuotePicker'
import { inline } from '@/components/ui/Inline'

/**
 * Contact form + facility cards — Figma 6369:757. 1920x871.
 * Row at x319 y100, 1282 wide: two 601px columns with an 80px gutter.
 *
 * Each column heads with an eyebrow pill, a 36px heading and a lead, then its
 * content. Column gap is 24 down to the content block.
 *
 * ===========================================================================
 * MOBILE — the frame splits this single section in TWO, in this order:
 *   "Section - Get a Quote"   6638:8418   white,    px20 py48, gap 24
 *   "Section - Facilities"    6638:8870   #f9fafb,  px20 py48, gap 24
 * (file BVtf2AOuUOcYbiMIlcKmbC, frame "Contact Us - Mobile" 6638:2221)
 *
 * Below lg the two desktop columns already stack in source order, and that
 * order IS the frame's order — so rather than splitting the component the
 * padding and the plate move onto each column and switch off again at lg.
 * The #f9fafb on the second column is what separates the two halves once they
 * are stacked; on the board they sit side by side on one white section, so it
 * is a `lg:bg-transparent` away from the desktop being untouched.
 *
 * Inside each column the frame groups eyebrow + heading + lead as a 12-gap
 * "Heading Block", where the desktop spaces all four children by 24. That
 * wrapper is `lg:contents`, so at lg it generates no box at all and the column
 * is the same four-child flex it has always been.
 * ===========================================================================
 */
const HEADING = 'font-sans text-[28px] font-semibold leading-[34px] tracking-[-0.5px] text-heading lg:text-[36px] lg:leading-[1.2] lg:tracking-normal'
const LEAD = 'font-roboto text-[15px] leading-[22px] text-muted lg:text-[16px] lg:leading-[1.6]'
/** 6638:8419 / 6638:8871 — the mobile-only 12-gap heading group. */
const HEAD_BLOCK = 'flex w-full flex-col items-center gap-[12px] text-center lg:contents lg:text-left'
/** A column: full bleed and self-padding on a phone, 601px on the board. */
const COLUMN = 'flex w-full shrink-0 flex-col items-start gap-[24px] px-[20px] py-[48px] lg:w-[601px] lg:p-0'

/**
 * `variant` (29 Sep 2026): the same section on /contact-us/, /quote/ and
 * /request-a-pickup/. Only the form's heading block and the form's variant
 * change; see ContactForm.
 */
export async function ContactSection({ top, height, variant = 'contact' }: { top: number; height: number; variant?: FormVariant }) {
  const { FACILITIES, FORM, SERVICE_INTEREST, HERO_LOCATIONS, NO_PICKUP, QUOTE_PAGE, PICKUP_PAGE } = await content('contact')
  const head = variant === 'quote' ? QUOTE_PAGE.form : variant === 'pickup' ? PICKUP_PAGE.form : FORM
  const help = { copy: NO_PICKUP, sites: dropoffSites(), mailInHref: MAIL_IN.href }
  return (
    <Section top={top} height={height} label="6369:757" className="bg-white">
      {/*
        Scroll target for CONTACT_FORM_HREF, QUOTE_HREF and quoteHref():
        every "Get a Quote" button on the site, the hero's quote card and the
        "Don't See Your Item?" band land here. An offset span rather than an
        id on the section, so the offset can differ by width:
          phone: 92 above the section, the height of the sticky bar (36px
                 strip + 56px header row, MobileNav), so the section starts
                 just under it;
          board: the section's own top edge. The desktop header is not
                 sticky, so nothing covers it, and the "Get in Touch" pill
                 lands 100 below the window's top with no hero showing
                 (Asim, 25 Sep 2026, with a screenshot of exactly that view;
                 the old 140 offset left a band of the hero above it).
      */}
      <span id="contact-form" className="absolute -top-[92px] lg:top-0" aria-hidden="true" />
      <Box x={319} y={100} w={1282} className="flex flex-col items-start gap-0 lg:flex-row lg:gap-[80px]">
        <div className={COLUMN} data-figma="6638:8418">
          <div className={HEAD_BLOCK}>
            <Eyebrow>{inline(head.eyebrow)}</Eyebrow>
            <h2 className={HEADING}>{inline(head.heading)}</h2>
            <p className={LEAD}>{inline(head.lead)}</p>
            {/* Who the quote is for (Figma 7465:9284, phone 7465:9964): the
                choice made in the "Who is this for?" picker, and a link to
                make it again. Business only, so the chip never changes. */}
            {variant === 'quote' && (
              <div className="flex items-center gap-[12px] lg:-mt-[10px]">
                <span className="flex items-center gap-[6px] rounded-full bg-[#eaf4f5] px-[12px] py-[6px]">
                  <Image src="/images/quote/building-14.svg" alt="" width={14} height={14} unoptimized className="size-[14px]" />
                  <span className="font-sans text-[12.5px] font-semibold leading-[1.2] text-brand whitespace-nowrap">Business / Commercial</span>
                </span>
                <QuoteChangeButton className="font-sans text-[14px] font-semibold leading-[1.3] text-brand underline underline-offset-2 hover:text-[#04717a]" />
              </div>
            )}
          </div>
          <ContactForm form={FORM} serviceInterest={SERVICE_INTEREST} heroLocations={HERO_LOCATIONS} variant={variant} help={help} />
        </div>

        <div className={`${COLUMN} bg-[#f9fafb] lg:bg-transparent`} data-figma="6638:8870">
          <div className={HEAD_BLOCK}>
            <Eyebrow>{inline(FACILITIES.eyebrow)}</Eyebrow>
            <h2 className={HEADING}>{inline(FACILITIES.heading)}</h2>
            <p className={LEAD}>{inline(FACILITIES.lead)}</p>
          </div>

          {/* Cards are 16 apart on the phone (6638:8876), 20 on the board. The
              card itself is the same object at both widths — p28, r12, #eaf4f5,
              gap 16 — so only the rail between them moves. */}
          <div className="flex w-full flex-col gap-[16px] lg:gap-[20px]">
            {FACILITIES.cards.map((c) => (
              /* The two `[&_span:last-child]` rules reach into InfoRow (shared,
                 not this task's file) to give its text the `min-w-px` and the
                 break-on-overflow the frame draws on it. Without them
                 "widispatch@recycletechnologies.com" is one unbreakable
                 271px word in a 248px slot and it prints through the card.
                 No-ops at lg, where the slot is 499px — kept unprefixed so the
                 selector is stated once. */
              <article key={c.name} className="flex w-full flex-col gap-[16px] rounded-[12px] bg-[#eaf4f5] p-[28px] [&_span:last-child]:min-w-px [&_span:last-child]:break-words">
                <h3 className="font-sans text-[19px] font-medium leading-none text-heading">{inline(c.name)}</h3>
                <InfoRow glyph="pin" text={c.address} />
                <InfoRow glyph="phone" text={c.phone} href={`tel:${c.phone.replace(/[^+\d]/g, '')}`} />
                <InfoRow glyph="mail" text={c.email} href={`mailto:${c.email}`} />
              </article>
            ))}
          </div>
        </div>
      </Box>
    </Section>
  )
}
