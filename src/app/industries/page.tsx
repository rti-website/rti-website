import { Canvas } from '@/components/design/Frame'
import { pageMetadata } from '@/lib/page-meta'
import { Header } from '@/components/sections/Header'
import { Footer } from '@/components/sections/Footer'
import { FOOTER_H } from '@/lib/layout'
import { ServiceHero } from '@/components/sections/service/ServiceHero'
import { IndustriesCatalog } from '@/components/sections/IndustriesCatalog'
import { CertificationsBand } from '@/components/sections/services/CertificationsBand'
import { ServicesCta } from '@/components/sections/services/ServicesCta'
import { SEO } from '@/data/industries'
import { content } from '@/lib/page-content'
import { HERO_PHOTOS } from '@/data/hero-photos'
import { PICKUP_HREF, QUOTE_HREF } from '@/lib/urls'
import { setPagePath } from '@/lib/page-scope'
import { Main } from '@/components/ui/Main'

/**
 * All Industries — a 1:1 build of Figma frame 6246:1006 (1920 x 3068).
 *
 * Every section keeps its exact Figma height and the design's 150px gap.
 * Nothing needed resizing here: unlike the service detail pages, this frame
 * has no long-form prose, and the doc's seven industries fit the grid the
 * design drew (Figma fills it with eight cards but only five distinct ones).
 *
 *   Section          Node        y           h
 *   Header           6246:1232   0           140
 *   Hero             6246:1008   140         470
 *   All Industries   6246:1023   610         722       (x319, w1282)
 *   Certifications   6246:1064   1482        299.035
 *   Closing CTA      6246:1081   1931.035    456
 *   Footer           6246:1089   2387.035    681
 *                                            = 3068.035, drawn as 3068
 *
 * !! NEW URL !! The live site has no industries page — /industries/ returns
 * the homepage, as every unresolvable path on that site does. So there is no
 * live title, description or H1 to port, and the metadata here was written
 * from the content doc. See src/data/industries.ts for the full note.
 *
 * MOBILE — frame 6638:8497 "All Industries - Mobile" (390 wide), which stacks
 * the same six sections in this source order. Only the catalogue is styled for
 * it here; IndustriesCatalog carries that work. The hero, certifications band
 * and closing CTA are ServiceHero / CertificationsBand / ServicesCta, shared
 * with the ten service detail pages, /blog/, /contact-us/ and a dozen others,
 * and are converted by whoever owns those components — not from here.
 *
 * THE MOBILE FRAME'S COPY IS PLACEHOLDER THROUGHOUT and is not followed;
 * CLAUDE.md rule 6. It draws the shared boilerplate lead, certifications
 * paragraph and closing CTA rather than this page's own, and its card grid is
 * the homepage's eight placeholder categories rather than these seven
 * industries — the same "only five distinct cards" tell src/data/industries.ts
 * already records about the desktop frame. Flagged for Aqeel, not acted on.
 */
export const generateMetadata = () => pageMetadata({
  url: '/industries/',
  title: SEO.title,
  description: SEO.description,
})

const FOOTER_TOP = 2387.035

export default async function IndustriesPage() {
  setPagePath('/industries/')
  const { CATALOGUE_HEADING, CTA, HERO, INDUSTRIES } = await content('industries')
  // The shared compliance line, from its own document (it was
  // CERTIFICATIONS_BODY, a copy of it in src/data/industries.ts).
  const { CERT_COPY } = await content('certifications')
  return (
    /* The page ends where the footer does. This was a literal 3008 (2387 + the
       old 621 footer) — the one route that did not follow FOOTER_H, so the
       taller footer of 23 Sep 2026 would have been cut off here. */
    <Canvas height={FOOTER_TOP + FOOTER_H}>
      <Header />
      <Main>
        <ServiceHero
          label="6246:1008"
          crumbs={HERO.crumbs}
          h1={HERO.h1}
          lead={HERO.lead}
          // Schedule a Pickup + Get a Quote, as on each industry page (6 Oct 2026).
          pickupCta={{ label: 'Schedule a Pickup', href: PICKUP_HREF }}
          cta={{ label: 'Get a Quote', href: QUOTE_HREF }}
          centerY
          {...HERO_PHOTOS.industries}
        />

        <IndustriesCatalog
          top={610} height={722} label="6246:1023"
          heading={CATALOGUE_HEADING}
          industries={INDUSTRIES}
        />

        <CertificationsBand top={1482} label="6246:1064" body={CERT_COPY.body} />

        <ServicesCta top={1931.035} label="6246:1081" content={CTA} />
      </Main>
      <Footer top={FOOTER_TOP} />
    </Canvas>
  )
}
