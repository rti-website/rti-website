import Image from 'next/image'
import Link from 'next/link'
import { FlowCanvas } from '@/components/design/Frame'
import { Header } from '@/components/sections/Header'
import { Footer } from '@/components/sections/Footer'
import { Btn } from '@/components/ui/Bits'
import { QuickInfoBar } from '@/components/sections/locations/LocationQuickInfo'
import { DirectionsPanel } from '@/components/sections/locations/LocationDirections'
import { FOOTER_H } from '@/lib/layout'
import { PICKUP_HREF, QUOTE_HREF, absolute, href, outboundRel } from '@/lib/urls'
import { breadcrumbNode, faqNode, graph, serviceNode } from '@/lib/schema'
import { SITE } from '@/lib/site'
import type { AboutBlock, AreaSection, CompanyLine, CountyPage as Page } from '@/data/county-pages/types'
import { content } from '@/lib/page-content'
import type { DocData } from '@/content/registry'
import { inline, plain } from '@/components/ui/Inline'
import { Main } from '@/components/ui/Main'

/** The blocks every county and area page shares (src/data/county-pages/shared.ts), as Admin -> Pages has them. */
type Shared = DocData<'county-shared'>

/**
 * A county recycling page — the eleven of 29 Sep 2026 (Figma
 * BVtf2AOuUOcYbiMIlcKmbC; copy in src/data/county-pages/, see types.ts).
 * Built from the Anoka frames, board 7015:13572 and phone 7015:13994; the
 * other ten are the same template with their own copy and photo.
 *
 * FLOW, like CityServicePage: every section is an auto-layout column in the
 * frame, so it is laid out in normal flow on FlowCanvas. Numbers are the
 * phone frame's, with the board's at `lg:`. Row breaks the board draws
 * (six pills a row, three sights a row) are kept as rows there; the phone
 * frame draws two pills a row and one sight a row, and so does this.
 *
 * The frames export both buttons with their label the colour of their fill
 * (teal on teal, white on white), which is the button component losing its
 * colour in export; they are drawn as the Figma preview shows them, white on
 * teal and teal on white.
 */
export async function CountyPage({ page }: { page: Page }) {
  const shared = await content('county-shared')
  const trail = trailOf(page).map((c) => ({ name: c.label, url: c.href ?? page.url }))
  const schema = graph(
    ...(page.hero.noCrumbs ? [] : [breadcrumbNode(trail)]),
    serviceNode({ name: page.service ?? 'Electronics Recycling', url: page.url, description: page.seo.description, areaServed: [page.areaServed ?? `${page.county}, ${page.state}`] }),
    ...(page.schema ? [recyclingCenterNode(page)] : []),
    ...(page.sections ?? []).flatMap((s) => s.kind === 'faq' ? [faqNode(s.items)] : []),
  )
  return (
    <FlowCanvas>
      <Header />
      <Main>
        <Hero page={page} />
        {page.quickInfo && (
          /* 7233:9339 — the facility pages' bar, white band, py50. */
          <section data-figma="7233:9339" className="flex flex-col items-center bg-white px-[20px] py-[32px] lg:px-0 lg:py-[50px]">
            <QuickInfoBar items={page.quickInfo.map((q) => ({ ...q, external: q.href?.startsWith('http') }))} />
          </section>
        )}
        {page.notice && <Notice notice={page.notice} />}
        {page.directions && (
          /* 7233:9372 — the facility pages' map row, #fcfcfc, py70. */
          <section data-figma="7233:9372" className="flex flex-col items-center bg-[#fcfcfc] px-[20px] py-[44px] lg:px-0 lg:py-[70px]">
            <DirectionsPanel {...page.directions} phone={page.directions.tel} />
          </section>
        )}
        <About page={page} />
        {!page.noServices && <Services heading={page.servicesHeading} shared={shared} noDropOff={page.noDropOff} />}
        <Cta shared={shared} />
        {(() => {
          /* A heading-only text section right before the feature cards
             ("Why Choose Recycle Technologies", Lewisburg and others) is drawn
             as the cards' own heading, in their band (3 Nov 2026: it used to
             float in a white band of its own, a gap away from its cards). The
             data keeps both entries, so Admin -> Pages edits keep their place. */
          const list = page.sections ?? legacySections(page)
          return list.map((s, i) => {
            const next = list[i + 1]
            if (s.kind === 'text' && s.blocks.length === 0 && next?.kind === 'features') return null
            const prev = list[i - 1]
            const heading = s.kind === 'features' && prev?.kind === 'text' && prev.blocks.length === 0 ? prev.heading : undefined
            /* Two white text bands in a row ("What This Location Accepts" then
               "Dropping Off at This Location") read as one: the gap between
               them is one band's padding, not two (4 Nov 2026, Aaqib). */
            const white = (x?: AreaSection) => !!x && (x.kind === 'faq' || (x.kind === 'text' && x.blocks.length > 0))
            const join = { top: white(s) && white(prev), bottom: white(s) && white(next) }
            return <Section key={i} section={s} wrap={!!page.sections} shared={shared} heading={heading} join={join} />
          })
        })()}
        {page.company && <Company company={page.company} shared={shared} />}
      </Main>
      <div className="relative lg:h-[var(--footer-h)]" style={{ '--footer-h': `${FOOTER_H}px` } as React.CSSProperties}>
        <Footer top={0} />
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
    </FlowCanvas>
  )
}

/** The page's own facility as a RecyclingCenter (a LocalBusiness), from `schema`. */
function recyclingCenterNode(page: Page) {
  const b = page.schema!
  return {
    '@type': 'RecyclingCenter',
    '@id': `${absolute(page.url)}#facility`,
    name: b.name,
    url: absolute(page.url),
    parentOrganization: { '@id': `${SITE.origin}/#organization` },
    address: { '@type': 'PostalAddress', streetAddress: b.street, addressLocality: b.locality, addressRegion: b.region, postalCode: b.postalCode, addressCountry: 'US' },
    telephone: b.telephone,
    ...(b.email ? { email: b.email } : {}),
    geo: { '@type': 'GeoCoordinates', latitude: b.geo.lat, longitude: b.geo.lng },
    openingHoursSpecification: b.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
  }
}

/** Split a list into rows of n, for the rows the frames draw. */
function rows<T>(list: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n))
  return out
}

/** The first batch's fixed order: Items (or the Pioneers cards), then Top Sights. */
function legacySections(page: Page): AreaSection[] {
  const out: AreaSection[] = []
  if (page.items) out.push({ kind: 'items', heading: page.items.heading })
  if (page.features) out.push({ kind: 'features', cards: page.features })
  if (page.sights) out.push({ kind: 'sights', heading: page.sights.heading, items: page.sights.items })
  return out
}

type Join = { top: boolean; bottom: boolean }

function Section({ section: s, wrap, shared, heading, join }: { section: AreaSection; wrap: boolean; shared: Shared; heading?: string; join?: Join }) {
  switch (s.kind) {
    case 'items': return <Items heading={s.heading} wrap={wrap} groups={shared.COUNTY_ITEMS} />
    case 'features': return <Features cards={s.cards} icons={shared.COUNTY_FEATURE_ICONS} heading={heading} />
    case 'sights': return <Sights sights={s} />
    case 'text': return <TextSection heading={s.heading} blocks={s.blocks} join={join} />
    case 'products': return <Products heading={s.heading} items={s.items} />
    case 'faq': return <TextSection heading={s.heading} blocks={[{ list: s.items.map((x) => ({ title: x.q, text: x.a })) }]} join={join} />
  }
}

/**
 * Old copy with its links: "[this form](quote)" -> the quote form,
 * "[this form](pickup)" -> the pickup form (a sentence about pickups),
 * "[Click here](mailin)" -> /mail-in-recycling/. See types.ts.
 * "[TV recycling services](/tv-recycling/)" -> that page on this site (8 Oct
 * 2026, for the old copy's links to pages that are live here; through href()).
 */
const RICH_HREF = { quote: QUOTE_HREF, pickup: PICKUP_HREF, mailin: href('/mail-in-recycling/') }
function Rich({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\((?:quote|pickup|mailin|\/[a-z0-9\-/]*)\))/)
  return (
    <>
      {parts.map((part, i) => {
        const m = /^\[([^\]]+)\]\((quote|pickup|mailin|\/[a-z0-9\-/]*)\)$/.exec(part)
        if (!m) return part
        const to = m[2]!.startsWith('/') ? href(m[2]!) : RICH_HREF[m[2] as keyof typeof RICH_HREF]
        return <Link key={i} href={to} className="text-brand underline-offset-2 hover:underline">{plain(m[1])}</Link>
      })}
    </>
  )
}

/* ------------------------------------------------------------------ hero -- */

/**
 * Hero — 470 on the board (7015:13574), 276 on the phone (7015:14008). The
 * photo is 1920x1081 at the frame's y (-372; -389 on Washington, WI) under
 * a navy wash rising from the bottom and a green one from the left. On the
 * phone the visible photo layer is 878x494 at (-223, -108), under a 505 wide
 * green wash from x-6 and, on most frames, a dark tint; there is no navy and
 * no breadcrumb.
 */
function Hero({ page }: { page: Page }) {
  /* Every Schedule a Pickup goes with a Get a Quote (Aaqib, 21 Oct 2026: "have
     to make the cta same in all places"): a hero whose one button is the
     pickup form takes the quote button as its second, drawn as the pair. */
  const h = { ...page.hero, secondary: page.hero.secondary ?? (page.hero.button.href.includes('/request-a-pickup/') ? { label: 'Get a Quote', href: QUOTE_HREF } : undefined) }
  return (
    <section data-figma={page.figma.board} className={`relative overflow-hidden bg-navy lg:h-[470px] ${h.third ? 'h-[350px]' : h.secondary ? 'h-[310px]' : 'h-[276px]'}`}>
      <div aria-hidden="true" className="absolute left-[-223px] top-[-108px] h-[494px] w-[878px] lg:left-1/2 lg:top-[var(--img-t)] lg:h-[1081px] lg:w-[1920px] lg:-translate-x-1/2"
        style={{ '--img-t': `${h.imageTop ?? -372}px` } as React.CSSProperties}>
        {h.image && <Image src={h.image} alt="" fill priority sizes="(width < 64rem) 878px, 1920px" className="object-cover" />}
        {h.phoneOverlay && <span className="absolute inset-0 lg:hidden" style={{ background: h.phoneOverlay }} />}
        {h.overlay && <span className="absolute inset-0 max-lg:hidden" style={{ background: h.overlay }} />}
      </div>
      <span aria-hidden="true" className="absolute inset-0 max-lg:hidden"
        style={{ backgroundImage: 'linear-gradient(0deg, rgba(11,31,58,0.6) 0%, rgba(11,31,58,0) 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0) 100%)' }} />
      <span aria-hidden="true" className="absolute inset-y-0 left-[-6px] w-[505px] lg:left-0 lg:w-full"
        style={{ backgroundImage: 'linear-gradient(90deg, rgba(27,122,61,0.639) 0%, rgba(27,122,61,0) 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0) 100%)' }} />

      {/* Text — crumbs at y131, H1 at 158, lead at 250, button at 294 on the
          board: one block centred on the band. */}
      <div className="relative flex h-full flex-col items-center justify-center px-[40px] text-center lg:mx-auto lg:w-[1282px] lg:items-start lg:px-0 lg:text-left">
        {!h.noCrumbs && <nav aria-label="Breadcrumb" className="max-lg:hidden lg:mb-[10px] lg:pl-[3px]">
          <ol className="flex items-center gap-[13px] font-roboto text-[11.011px] font-bold uppercase leading-[16.517px] tracking-[0.8909px]">
            {trailOf(page).map((c, i) => (
              <li key={c.label} className="flex items-center gap-[13px]">
                {i > 0 && <span aria-hidden="true" className={i === 1 ? 'text-white/50' : 'text-white'}>/</span>}
                {c.href
                  ? <Link href={c.href} className={i === 0 ? 'text-white/50 hover:text-white' : 'text-white hover:underline'}>{plain(c.label)}</Link>
                  : <span aria-current="page" className="text-white">{inline(c.label)}</span>}
              </li>
            ))}
          </ol>
        </nav>}
        <h1 className="w-full max-w-[310px] text-balance font-sans text-[28px] font-semibold leading-[1.2] text-white lg:max-w-[var(--h1-w)] lg:text-[60px] lg:leading-[84.7px] lg:tracking-[-2.03px]"
          style={{ '--h1-w': `${h.h1Width ?? 1156}px` } as React.CSSProperties}>
          {inline(h.h1)}
        </h1>
        <p className="mt-[8px] w-full max-w-[310px] font-roboto text-[13.5px] leading-[1.4] text-white/90 lg:mt-[7px] lg:min-h-[32px] lg:max-w-[777px] lg:text-[17px] lg:leading-[normal]">
          {inline(h.lead)}
        </p>
        {/* Phone 7015:14008: a 40px button, 14px, no arrow. */}
        <div className="mt-[16px] flex flex-wrap justify-center gap-[10px] lg:hidden">
          <HeroLink href={h.button.href}
            className={`btn-pop inline-flex h-[40px] items-center justify-center gap-[8px] rounded-[8px] px-[18px] font-roboto text-[14px] font-medium leading-[22.523px] tracking-[-0.0801px] backdrop-blur-[4px] ${h.secondary ? 'border border-white bg-white text-brand' : 'bg-brand text-white'}`}>
            {plain(h.button.label)}
          </HeroLink>
          {[h.secondary, h.third].filter((b): b is { label: string; href: string } => !!b).map((b) => (
            <HeroLink key={b.label} href={b.href}
              className="btn-pop inline-flex h-[40px] items-center justify-center gap-[8px] rounded-[8px] border border-white px-[14px] font-roboto text-[14px] font-medium leading-[22.523px] tracking-[-0.0801px] text-white backdrop-blur-[4px]">
              {plain(b.label)}
            </HeroLink>
          ))}
        </div>
        {/* 7233:9331 — with a second button the pair is white (teal text) and
            outlined white, 14 apart, 12 under the lead. */}
        <div className="max-lg:hidden lg:mt-[12px] lg:flex lg:gap-[14px]">
          <Btn href={h.button.href} external={isExternal(h.button.href)} variant={h.secondary ? 'whiteFill' : 'colored'} className={`backdrop-blur-[4px] ${h.secondary ? 'border border-white' : ''}`}>{plain(h.button.label)}</Btn>
          {[h.secondary, h.third].filter((b): b is { label: string; href: string } => !!b).map((b) => (
            <Btn key={b.label} href={b.href} external={isExternal(b.href)} variant="white" className="border border-white backdrop-blur-[4px]">{plain(b.label)}</Btn>
          ))}
        </div>
      </div>
    </section>
  )
}

const isExternal = (u: string) => /^https?:\/\//.test(u)

/** A hero button: Google Maps directions open in a new tab, everything else is a site link. */
function HeroLink({ href: to, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return isExternal(to)
    ? <a href={to} target="_blank" rel={outboundRel(to)} className={className}>{children}</a>
    : <Link href={to} className={className}>{children}</Link>
}

/** Home / Locations / <page>, as the board's breadcrumb reads. */
function trailOf(page: Page): { label: string; href: string | null }[] {
  return [
    { label: 'Home', href: href('/') },
    { label: 'Locations', href: href('/all-locations/') },
    ...(page.hero.parent ? [{ label: page.hero.parent.label, href: page.hero.parent.href }] : []),
    { label: page.hero.crumb, href: null },
  ]
}

/* ---------------------------------------------------------------- notice -- */

const NOTICE_ICON = { electronics: '/images/locations/mat-electronics.svg', bulbs: '/images/locations/mat-bulbs.svg' }

/**
 * A highlighted note under the quick-info bar (Blaine, 5 Oct 2026: "Two
 * buildings: use the right one"). The 1282 column, a #eaf4f5 plate, each line
 * with the materials tiles' teal icon box.
 */
function Notice({ notice }: { notice: NonNullable<Page['notice']> }) {
  return (
    <section className="bg-white px-[20px] pb-[32px] lg:px-0 lg:pb-[50px]">
      <div className="mx-auto flex w-full flex-col gap-[14px] rounded-[16px] border border-[#cfe5e7] bg-[#eaf4f5] px-[21px] py-[21px] lg:w-[1282px] lg:px-[36px] lg:py-[28px]">
        <h2 className="font-sans text-[18px] font-semibold leading-[normal] text-[#132119] lg:text-[20px]">{inline(notice.title)}</h2>
        <ul className="flex flex-col gap-[12px]">
          {notice.lines.map((l) => (
            <li key={l.text} className="flex items-center gap-[12px] font-roboto text-[14.5px] leading-[1.45] text-[#132119] lg:text-[15.5px]">
              <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-brand">
                <Image src={NOTICE_ICON[l.icon]} alt="" width={18} height={18} unoptimized className="size-[17px]" />
              </span>
              {inline(l.text)}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- about -- */

const P = 'font-roboto text-[14px] leading-[1.6] text-[#474747] max-lg:text-justify lg:text-[16px] lg:leading-[1.65]'

/**
 * Section - About (7016:9107): the heading, the paragraphs and, on most
 * frames, a bordered list. Anoka's list is its own 8px-inset card, 40 under
 * the text; the others sit in the text column, 18 under the paragraph before.
 */
function About({ page }: { page: Page }) {
  return <TextSection heading={page.about.heading} blocks={page.about.blocks} />
}

const H2 = 'font-sans text-[21px] font-semibold leading-[1.3] text-[#132119] max-lg:text-justify lg:text-[32px] lg:leading-[normal]'

/**
 * A heading and its blocks on white: About, and on the area pages the text
 * sections after the CTA ("Battery Disposal Services in Milwaukee", 7061:7029;
 * the "Recycling Locations" and "Shredding Locations" lists, 7060:5137 and
 * 7073:8209). Same column, sizes and 18 gaps as About in every frame.
 */
function TextSection({ heading, blocks, join }: { heading: string; blocks: AboutBlock[]; join?: Join }) {
  const pad = `${join?.top ? 'pt-0 lg:pt-0' : 'pt-[40px] lg:pt-[70px]'} ${join?.bottom ? 'pb-[28px] lg:pb-[40px]' : 'pb-[40px] lg:pb-[70px]'}`
  return (
    <section className={`bg-white px-[20px] lg:px-0 ${pad}`}>
      <div className="mx-auto flex w-full max-w-[350px] flex-col gap-[20px] lg:max-w-none lg:w-[1282px] lg:gap-[18px]">
        <h2 className={H2}>{inline(heading)}</h2>
        {blocks.map((b, i) => <Block key={i} block={b} />)}
      </div>
    </section>
  )
}

function Block({ block }: { block: AboutBlock }) {
  if ('p' in block) return <p className={P}><Rich text={block.p} /></p>
  if ('h2' in block) return <h2 className={H2}>{inline(block.h2)}</h2>
  if ('h' in block) return <h3 className="font-sans text-[18px] font-semibold leading-[1.3] text-[#132119] lg:mt-[4px] lg:text-[22px] lg:leading-[normal]">{inline(block.h)}</h3>
  return (
    <div className={`overflow-hidden rounded-[14px] border border-[#e6e6e6] bg-white lg:rounded-[16px] ${block.padded ? 'lg:mt-[22px] lg:p-[8px]' : ''}`}>
      {block.list.map((it, i) => (
        <div key={it.title} className={`flex flex-col gap-[6px] p-[20px] lg:gap-[8px] lg:px-[32px] lg:py-[24px] ${i < block.list.length - 1 ? 'border-b border-[#ededed]' : ''}`}>
          <h3 className="font-sans text-[15.5px] font-medium leading-[normal] text-[#132119] lg:text-[18px]">
            {it.href ? <Link href={it.href} className="hover:text-brand">{plain(it.title)}</Link> : it.title}
          </h3>
          {it.text && <p className="font-roboto text-[13.5px] leading-[1.55] text-[#474747] max-lg:text-justify lg:text-[15.5px] lg:leading-[1.6]"><Rich text={it.text} /></p>}
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------- services -- */

/**
 * Section - Service Options (7016:9108): three cards, stacked on the phone.
 * Some area frames put a heading over them, 24 above the cards (7060:4075).
 */
function Services({ heading, shared, noDropOff = false }: { heading?: string; shared: Shared; noDropOff?: boolean }) {
  /* Without Residential Drop-Off the two cards sit centred (Williamston, 11 Nov 2026). */
  const cards = noDropOff ? shared.COUNTY_SERVICES.filter((s) => !s.icon.includes('drop-off')) : shared.COUNTY_SERVICES
  return (
    <section className="bg-[#fcfcfc] px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      {heading && <h2 className="mb-[16px] text-center font-sans text-[21px] font-semibold leading-[1.3] text-[#132119] lg:mb-[24px] lg:text-[32px] lg:leading-[normal]">{inline(heading)}</h2>}
      <div className="mx-auto flex w-full max-w-[350px] flex-col gap-[16px] lg:max-w-none lg:w-[1272px] lg:flex-row lg:justify-center lg:gap-[24px]">
        {cards.map((s) => (
          <div key={s.title} className="flex flex-col gap-[14px] rounded-[12px] border border-[#e6e6e6] bg-white px-[24px] py-[26px] lg:min-h-[285px] lg:w-[408px] lg:gap-[16px] lg:px-[30px] lg:py-[32px]">
            <span className="grid size-[44px] place-items-center rounded-full bg-brand lg:size-[48px]">
              <Image src={s.icon} alt="" width={22} height={22} className="size-[20px] lg:size-[22px]" />
            </span>
            <h2 className="font-sans text-[17px] font-medium leading-[normal] text-[#132119] lg:text-[19px]">{inline(s.title)}</h2>
            <p className="font-roboto text-[13.5px] leading-[1.55] text-[#7e7e7e] lg:flex-1 lg:text-[15px] lg:leading-[1.58]">{inline(s.text)}</p>
            <div className="flex flex-wrap gap-x-[16px] gap-y-[14px] lg:gap-[16px]">
              {s.links.map((l) => {
                const inner = (
                  <>
                    {inline(l.label)}
                    <Image src="/images/icons/arrow-teal.svg" alt="" width={14} height={11} className="h-[10px] w-[13px] lg:h-[11px] lg:w-[14px]" />
                  </>
                )
                const cls = 'inline-flex items-center gap-[6px] font-roboto text-[13.5px] font-medium leading-[normal] text-brand hover:underline lg:text-[14.5px]'
                return l.external
                  ? <a key={l.label} href={l.href} target="_blank" rel={outboundRel(l.href)} className={cls}>{inner}</a>
                  : <Link key={l.label} href={l.href} className={cls}>{inner}</Link>
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------- cta -- */

/** Section - CTA Banner (7016:9109): 165.39deg on the board, 135.74deg on the phone. */
function Cta({ shared }: { shared: Shared }) {
  const COUNTY_CTA = shared.COUNTY_CTA
  return (
    <section className="bg-[linear-gradient(135.74deg,#0b1f3a_7.2464%,#1b7a3d_79.71%)] px-[20px] py-[56px] lg:bg-[linear-gradient(165.39deg,#0b1f3a_7.2464%,#1b7a3d_79.71%)] lg:px-0 lg:py-[80px]">
      <div className="mx-auto flex w-full flex-col items-center gap-[16px] text-center lg:w-[900px] lg:gap-[20px]">
        <h2 className="font-sans text-[23px] font-semibold leading-[normal] text-white lg:text-[34px]">{inline(COUNTY_CTA.heading)}</h2>
        <p className="font-roboto text-[14.5px] leading-[normal] text-white/85 lg:text-[17px]">{inline(COUNTY_CTA.body)}</p>
        <Btn href={COUNTY_CTA.button.href} variant="coloredWhite" className="justify-center backdrop-blur-[4px] max-lg:h-[46px] max-lg:w-[200px]">{plain(COUNTY_CTA.button.label)}</Btn>
      </div>
    </section>
  )
}

/* ----------------------------------------------------------------- items -- */

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <li className="inline-flex h-[32px] items-center whitespace-nowrap rounded-full bg-[#eaf4f5] px-[14px] font-sans text-[12.5px] font-medium leading-none text-[#132119] lg:h-[36px] lg:px-[16px] lg:text-[13.5px]">
      {children}
    </li>
  )
}

/**
 * Section - Items We Accept (7016:9110): four groups. The first county frames
 * break the pills six a row on the board and two on the phone; the area
 * frames (7060:4119, phone 7060:5836) let them wrap in a 1200 column (350 on
 * the phone) and centre each line, `wrap`.
 */
function Items({ heading, wrap = false, groups }: { heading: string; wrap?: boolean; groups: Shared['COUNTY_ITEMS'] }) {
  return (
    <section className="bg-[#fcfcfc] px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      <div className="mx-auto flex w-full flex-col items-center gap-[30px] lg:w-[1282px] lg:gap-[40px]">
        <h2 className="text-center font-sans text-[22px] font-semibold leading-[normal] text-[#132119] lg:text-[32px]">{inline(heading)}</h2>
        {groups.map((g) => (
          <div key={g.title} className="flex w-full flex-col items-center gap-[12px] lg:gap-[16px]">
            <h3 className="text-center font-sans text-[16px] font-medium leading-[normal] text-brand lg:text-[19px]">{inline(g.title)}</h3>
            {wrap ? (
              <ul className="flex w-full max-w-[350px] flex-wrap justify-center gap-[8px] lg:max-w-none lg:w-[1200px] lg:gap-[10px]">
                {g.items.map((x) => <Pill key={x}>{inline(x)}</Pill>)}
              </ul>
            ) : (
              <>
                <div className="flex flex-col items-center gap-[8px] lg:hidden">
                  {rows(g.items, 2).map((r) => <ul key={r.join()} className="flex justify-center gap-[8px]">{r.map((x) => <Pill key={x}>{inline(x)}</Pill>)}</ul>)}
                </div>
                <div className="flex flex-col items-center gap-[10px] max-lg:hidden">
                  {rows(g.items, 6).map((r) => <ul key={r.join()} className="flex justify-center gap-[10px]">{r.map((x) => <Pill key={x}>{inline(x)}</Pill>)}</ul>)}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- features -- */

/**
 * Section - Feature Block (Scott 7027:21191, Benton 7038:28622; the area
 * pages' 7061:6988 …): cards two a row on the board, rows centred, so an odd
 * last card (Document Shredding Minnesota's fifth, 7073:8142) sits in the
 * middle. The four icons repeat in order.
 */
function Features({ cards, icons, heading }: { cards: { title: string; text: string }[]; icons: string[]; heading?: string }) {
  return (
    <section className="bg-[#fcfcfc] px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      {heading && (
        <div className="mx-auto mb-[20px] w-full max-w-[350px] lg:mb-[40px] lg:max-w-none lg:w-[1282px]">
          <h2 className={H2}>{inline(heading)}</h2>
        </div>
      )}
      <div className="mx-auto flex w-full max-w-[350px] flex-col gap-[16px] lg:max-w-none lg:w-[1264px] lg:flex-row lg:flex-wrap lg:items-start lg:justify-center lg:gap-x-[24px] lg:gap-y-[40px]">
        {cards.map((c, i) => (
          <div key={c.title} className="flex flex-col gap-[12px] rounded-[12px] border border-[#e6e6e6] bg-white p-[22px] lg:w-[620px] lg:gap-[14px] lg:p-[32px]">
            <span className="grid size-[44px] place-items-center rounded-full bg-brand lg:size-[48px]">
              <Image src={icons[i % icons.length]!} alt="" width={22} height={22} className="size-[20px] lg:size-[22px]" />
            </span>
            <h2 className="font-sans text-[17px] font-medium leading-[normal] text-[#132119] lg:text-[20px]">{inline(c.title)}</h2>
            <p className="font-roboto text-[13.5px] leading-[1.55] text-[#7e7e7e] lg:text-[15px] lg:leading-[1.6]">{inline(c.text)}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- products -- */

/**
 * Recycling kit cards (Ohio and Florida kit pages, 8 Oct 2026): the feature
 * cards' plate, three a row on the board, stacked on the phone; each kit's
 * name and its two links to the EZ on the Earth product page, new tab.
 */
function Products({ heading, items }: { heading: string; items: { title: string; href: string }[] }) {
  return (
    <section className="bg-[#fcfcfc] px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      <div className="mx-auto flex w-full max-w-[350px] flex-col items-center gap-[20px] lg:max-w-none lg:w-[1282px] lg:gap-[30px]">
        <h2 className="text-center font-sans text-[21px] font-semibold leading-[normal] text-[#132119] lg:text-[32px]">{inline(heading)}</h2>
        <ul className="flex w-full flex-col gap-[16px] lg:flex-row lg:flex-wrap lg:justify-center lg:gap-[24px]">
          {items.map((p) => (
            <li key={p.href} className="flex flex-col gap-[16px] rounded-[12px] border border-[#e6e6e6] bg-white p-[22px] lg:w-[400px] lg:p-[28px]">
              <h3 className="font-sans text-[16px] font-medium leading-[1.4] text-[#132119] lg:flex-1 lg:text-[18px]">{inline(p.title)}</h3>
              <div className="flex flex-wrap gap-[10px]">
                <Btn href={p.href} external variant="colored" className="max-lg:h-[42px] max-lg:px-[18px]">Add to Cart</Btn>
                <Btn href={p.href} external variant="bordered" className="max-lg:h-[42px] max-lg:px-[18px]">Learn More</Btn>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- sights -- */

/** Section - Top Sights (7016:9111): three a row on the board, one a row on the phone. */
function Sights({ sights }: { sights: { heading: string; items: string[] } }) {
  const tile = (x: string) => (
    <li key={x} className="flex h-[54px] w-full items-center gap-[12px] rounded-[10px] bg-[#eaf4f5] px-[20px] lg:h-[60px] lg:w-auto lg:px-[22px]">
      <span aria-hidden="true" className="size-[7px] shrink-0 rounded-full bg-brand lg:size-[8px]" />
      <span className="font-sans text-[14px] font-medium leading-[normal] text-[#132119] lg:whitespace-nowrap lg:text-[15px]">{inline(x)}</span>
    </li>
  )
  return (
    <section className="bg-white px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      <div className="mx-auto flex w-full max-w-[350px] flex-col items-center gap-[20px] lg:max-w-none lg:w-[1282px] lg:gap-[30px]">
        <h2 className="text-center font-sans text-[21px] font-semibold leading-[normal] text-[#132119] lg:w-[1000px] lg:text-[32px]">{inline(sights.heading)}</h2>
        <ul className="flex w-full flex-col gap-[12px] lg:hidden">{sights.items.map(tile)}</ul>
        <div className="flex flex-col items-center gap-[16px] max-lg:hidden">
          {rows(sights.items, 3).map((r) => <ul key={r.join()} className="flex justify-center gap-[16px]">{r.map(tile)}</ul>)}
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- company -- */

/** Section - Company Info (7016:9112): one card, text left and hours right on the board. */
function Company({ company: c, shared }: { company: NonNullable<Page['company']>; shared: Shared }) {
  return (
    <section className="bg-[#fcfcfc] px-[20px] py-[40px] lg:px-0 lg:py-[70px]">
      <div className="mx-auto flex w-full max-w-[350px] flex-col gap-[20px] rounded-[14px] border border-[#e6e6e6] bg-white px-[26px] py-[30px] lg:max-w-none lg:w-[1059px] lg:flex-row lg:items-center lg:gap-[60px] lg:rounded-[16px] lg:px-[48px] lg:py-[40px]">
        <div className="flex flex-col gap-[20px] lg:w-[500px] lg:gap-[10px]">
          <h2 className="font-sans text-[20px] font-semibold leading-[normal] text-[#132119] lg:text-[26px]">{inline(c.name)}</h2>
          <p className="font-roboto text-[14px] leading-[1.58] text-[#7e7e7e] lg:text-[15.5px] lg:leading-[1.6]">{inline(c.text)}</p>
        </div>
        <span aria-hidden="true" className="h-px w-full bg-[#e6e6e6] lg:h-[120px] lg:w-px" />
        <ul className="flex flex-col gap-[12px] lg:w-[340px] lg:gap-[10px]">
          {c.lines.map((l) => (
            <li key={l.text} className="flex items-center gap-[10px] font-roboto text-[14px] leading-[normal] text-[#132119] lg:text-[15px]">
              <Image src={shared.COUNTY_LINE_ICONS[lineIcon(l)]} alt="" width={18} height={18} className="size-[17px] shrink-0 lg:size-[18px]" />
              {l.kind === 'phone' ? <a href={`tel:${l.tel}`} className="hover:text-brand">{plain(l.text)}</a>
                : l.kind === 'email' ? <a href={`mailto:${l.text}`} className="hover:text-brand">{plain(l.text)}</a>
                : l.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/**
 * The icon a line gets: the frames draw the clock by hours, and on the
 * mail-in cities' card (7084:67703) by the manager's name and number too,
 * with the phone by the email address.
 */
function lineIcon(l: CompanyLine): keyof Shared['COUNTY_LINE_ICONS'] {
  if (l.kind === 'phone') return l.icon ?? 'phone'
  if (l.kind === 'email') return 'phone'
  return 'hours'
}
