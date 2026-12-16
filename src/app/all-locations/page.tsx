import { Canvas } from '@/components/design/Frame'
import { FOOTER_H } from '@/lib/layout'
import { pageMetadata } from '@/lib/page-meta'
import { Header } from '@/components/sections/Header'
import { Footer } from '@/components/sections/Footer'
import { KitTip } from '@/components/ui/KitTip'
import { ServiceHero } from '@/components/sections/service/ServiceHero'
import { CTA_H, ClosingCta } from '@/components/sections/ClosingCta'
import { LocationsFinder } from '@/components/sections/locations/LocationsFinder'
import { LocationCards } from '@/components/sections/locations/LocationCards'
import { NationwideFacilities, type SiteLinks } from '@/components/sections/locations/NationwideFacilities'
import { loadLocations, materialLinks } from '@/lib/service-locations'
import { StateHubLinks } from '@/components/sections/locations/StateHubLinks'
import { LocationsCoverage } from '@/components/sections/locations/LocationsCoverage'
import { LIVE_SEO } from '@/data/locations'
import { content } from '@/lib/page-content'
import { HERO_PHOTOS } from '@/data/hero-photos'
import { setPagePath } from '@/lib/page-scope'
import { Main } from '@/components/ui/Main'

/**
 * Locations — a 1:1 build of Figma frame 6374:4194, at the live URL
 * /all-locations/ (the homepage's "See all Locations" button, 1 referring
 * domain, H1 "All Locations").
 *
 * Sections run flush, like /contact-us/ and /about-us.../:
 *
 *   Section        Node        Figma h    built h   why
 *   Header         —           140        140
 *   Hero           6374:4196   470        470
 *   Finder         6377:967    822        H.finder  map now full width, list gone
 *   Cards          6743:2450   696.05     H.cards   NEW 22 Sep 2026 — two facility cards (redrawn 25 Sep)
 *   States         —           —          H.states  NEW 14 Oct 2026 — the nine state hubs (the hub brief)
 *   Extended       —           —          H.extended NEW 30 Sep 2026 — "Extended Operations", the Chicago card (management)
 *   Nationwide     6831:2663   1634       H.nation  NEW 24 Sep 2026 — the eight partner sites (Chicago moved up 30 Sep)
 *   Coverage       6377:968    493        H.cover   doc paragraphs differ
 *   Closing CTA    6491:6580   456        H.cta
 *   Footer         6374:4353   681        681
 *
 * UPDATED 22 Sep 2026 to the designer's revised frame — Asim: "update the
 * location page". The finder lost its facility-row list and grew its map to
 * the full 1282; the rows came back as two full cards in a section of their
 * own, each linking to the facility's new page (/minnesota-recycling/ and
 * /wisconsin-recycling/). The frame went from 3910 to 3910 — it is a
 * coincidence of the finder shrinking by 80 and the cards adding 852 against
 * the old CTA's 399 — so do not read the unchanged total as "nothing moved".
 *
 * Heights are measured, not copied off the frame — every section is an
 * auto-layout column whose true height is its content plus its own padding, and
 * the doc's copy is not the copy the frame was drawn around. Re-measure with
 * `node scripts/measure-sections.mjs --route all-locations`.
 *
 * !! H1 !! Live is "All Locations"; the design says "Locations". Same H1
 * conflict the rest of the build carries into gate 2.
 *
 * MOBILE — "Locations - Mobile" 6638:2230 in file BVtf2AOuUOcYbiMIlcKmbC.
 * Nothing changes here: the heights and tops above go out as custom properties
 * and globals.css only applies them at lg, so below it every section is an
 * ordinary block in source order. Each section answers its own mobile node —
 * 6669:2420 for the finder, 6670:2383 for the coverage note.
 */
const H = {
  finder: 822,    // Figma 822 — the revised frame, map at full width
  cards:  712,    // Figma 696.05 (redrawn 25 Sep 2026: no hours, no chips) — measured; the lead sets a line longer than drawn
  states: 821,    // "Recycling by State" (14 Oct 2026, no frame) — measured; 821 since South Carolina made it ten (16 Nov 2026), four rows
  extended: 530,  // "Extended Operations" (30 Sep 2026, no frame) — measured: the card ends at 520
  nation: 1375,   // Figma 1634 with nine cards; eight since Chicago moved up to Extended (30 Sep 2026): measured 1275 + pb100
  cover:  491,    // Figma 493 — the doc's second paragraph is two pixels shorter
  cta:    CTA_H,  // the shared closing band
}

const HERO_TOP = 140
const HERO_H = 470
const FINDER_TOP = HERO_TOP + HERO_H
const CARDS_TOP  = FINDER_TOP + H.finder
const STATES_TOP = CARDS_TOP + H.cards
const EXT_TOP    = STATES_TOP + H.states
const NATION_TOP = EXT_TOP + H.extended
const COVER_TOP  = NATION_TOP + H.nation
const CTA_TOP    = COVER_TOP + H.cover
const FOOTER_TOP = CTA_TOP + H.cta

export const generateMetadata = () => pageMetadata({
  url: '/all-locations/',
  title: LIVE_SEO.title,
  description: LIVE_SEO.description,
})

export default async function LocationsPage() {
  setPagePath('/all-locations/')
  /* The nationwide cards link to their location pages once published
     (Admin -> Locations, 24 Sep 2026); read at build, revalidated on save. */
  const [all, { CTA, HERO }] = await Promise.all([loadLocations(), content('locations')])
  const links: SiteLinks = Object.fromEntries(all.sites.map((s) => [s.slug, {
    hub: s.published && s.hubPath.startsWith('/locations/') ? s.hubPath : undefined,
    materials: materialLinks(all, s.slug),
  }]))

  return (
    <Canvas height={Math.round(FOOTER_TOP + FOOTER_H)}>
      <Header />
      <Main>
        {/* Redrawn 25 Sep 2026 (6472:3919 / 6747:2569): the warehouse photo at
            1920x1081 from y-372 under its navy-to-clear overlay, and the
            larger H1 and lead ('large'). Crumbs stay "Home / Locations"; the
            frame's "Resources" is a slip. */}
        <ServiceHero
          label="6374:4196" crumbs={HERO.crumbs} h1={HERO.h1} lead={HERO.lead} size="large"
          note={HERO.kitTip ? <KitTip tip={HERO.kitTip} className="max-lg:justify-center max-lg:text-center" /> : undefined}
          {...HERO_PHOTOS.locations}
        />
        <LocationsFinder   top={FINDER_TOP} height={H.finder} />
        <LocationCards     top={CARDS_TOP}  height={H.cards} />
        <StateHubLinks     top={STATES_TOP} height={H.states} />
        <NationwideFacilities top={EXT_TOP} height={H.extended} block="EXTENDED" />
        <NationwideFacilities top={NATION_TOP} height={H.nation} links={links} />
        <LocationsCoverage top={COVER_TOP}  height={H.cover} />
        <ClosingCta top={CTA_TOP} label="6377:969" content={CTA} />
      </Main>
      <Footer top={FOOTER_TOP} />
    </Canvas>
  )
}
