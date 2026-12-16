import { Canvas } from '@/components/design/Frame'
import { FOOTER_H, HOME_BELOW_CERT_SHIFT, HOME_CASES_GROWTH, HOME_HOW_GROWTH, HOME_MAILIN_H, HOME_SERVICES_DELTA_VAR, HOME_SERVICES_GROWTH, HOME_TESTIMONIALS_GROWTH } from '@/lib/layout'
import { pageMetadata } from '@/lib/page-meta'
import { Header } from '@/components/sections/Header'
import { Hero } from '@/components/sections/Hero'
import { Certifications } from '@/components/sections/Certifications'
import { OurServices } from '@/components/sections/OurServices'
import { ImpactStats } from '@/components/sections/ImpactStats'
import { Industries } from '@/components/sections/Industries'
import { HowItWorks } from '@/components/sections/HowItWorks'
import { WhyChooseUs } from '@/components/sections/WhyChooseUs'
import { Locations } from '@/components/sections/Locations'
import { MailInBand } from '@/components/sections/MailInBand'
import { Testimonials } from '@/components/sections/Testimonials'
import { CaseStudies } from '@/components/sections/CaseStudies'
import { FaqCtaFooter } from '@/components/sections/FaqCtaFooter'
import { setPagePath } from '@/lib/page-scope'
import { Insertable, Main } from '@/components/ui/Main'

/**
 * Homepage — a 1:1 build of Figma frame 6023:3801 (1920 x 10391).
 *
 * Section offsets, all taken from the Figma canvas:
 *   Header          6107:2737      y0      h140
 *   Hero            6023:13152     y140    h940
 *   Certifications  6044:19732     y1080   h449
 *   Our Services    6532:2049      y1679   h969   (x319, w1282) — the enquiry card in the tab column since 25 Sep 2026
 *   Impact figures  6873:13941     y2798   h154   (x319, w1282) — new 25 Sep 2026; below moves +413 in all
 *   Industries      6023:12500     y2689   h887
 *   How It Works    6040:18591     y3726   h938   — the video card (2 Oct 2026); was 559; below moves +379
 *   Why Choose Us   6065:21652     y4435   h532   (x320, w1280)
 *   Locations       6024:14077     y5117   h1472
 *   Mail-in band    —              y6589   h200   — 9 Oct 2026 (SEO sheet); below moves +200
 *   Testimonials    6024:14149     y6739   h698   — four cards (25 Sep 2026); was 594; below moves +104 more
 *   Case Studies    6557:12903     y7483   h934   — was 6026:14726, 885; below moves +49 more
 *   FAQ/CTA/Footer  6044:20133     y8518   h1873
 *
 * Title and meta description are VERBATIM from the live homepage, captured
 * 15 Sep 2026. Per the migration plan they are not rewritten at launch.
 *
 * !! H1 CONFLICT !! The live H1 is "PAVE THE WAY For A CLEANER FUTURE"; the
 * redesign's is "Recycle Responsibly. Protect the Planet. Build a Cleaner
 * Tomorrow." The migration plan requires H1s ported verbatim and the staging
 * crawl diffs them, so this will surface as a blocking difference at gate 2.
 */
export const generateMetadata = () => pageMetadata({
  url: '/',
  title: 'Recycle Technologies: Electronics Recycling, ITAD & Shredding',
  description:
    'Full-service recycling facility for businesses handling e-waste, electronics, metals, bulbs, batteries, data destruction and logistics. Call (800) 969-5166.',
})

export default function HomePage() {
  setPagePath('/')
  return (
    /* 10391 is the frame's height with its 681px footer; `681 - FOOTER_H`
       trades that for the built footer. It was a literal 60 (681 - 621) until
       the footer grew to 755 on 23 Sep 2026. */
    <Canvas height={10391 + HOME_SERVICES_GROWTH + HOME_HOW_GROWTH + HOME_TESTIMONIALS_GROWTH + HOME_CASES_GROWTH + HOME_MAILIN_H - HOME_BELOW_CERT_SHIFT - (681 - FOOTER_H)} grow={HOME_SERVICES_DELTA_VAR}>
      <Header />
      <Main>
        <Hero />
        <Certifications />
        <OurServices />
        {/* Everything under Our Services rides one positioned wrapper whose
            top is the open tab's height difference (see OurServices), so a
            one-row tab pulls the rest of the page up instead of leaving a
            gap. The sections keep their own pinned tops inside it. */}
        {/* `lg:` because below it there is no board to pin to: the wrapper is an
            ordinary block and the sections inside it stack after Our Services.
            Left absolute at every width it covered the hero. `top` is ignored
            on a static box, so the inline style can stay as written. */}
        {/* An <Insertable> so a writer can add a section between any two of
            these too (Admin -> Pages, 16 Dec 2026); with none added it is the
            same div. */}
        <Insertable
          as="div" scope="h"
          className="transition-[top] duration-300 ease-out lg:absolute lg:inset-x-0"
          style={{ top: `var(${HOME_SERVICES_DELTA_VAR}, 0px)` }}
        >
          {/* The impact figures (6873:13941), 150 under Our Services since
              25 Sep 2026 — moved up from under the reviews. */}
          <ImpactStats />
          <Industries />
          <HowItWorks />
          <WhyChooseUs />
          <Locations />
          <MailInBand />
          <Testimonials />
          <CaseStudies />
          <FaqCtaFooter />
        </Insertable>
      </Main>
    </Canvas>
  )
}
