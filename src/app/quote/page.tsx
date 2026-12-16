import { Canvas } from '@/components/design/Frame'
import { pageMetadata } from '@/lib/page-meta'
import { FOOTER_H } from '@/lib/layout'
import { Header } from '@/components/sections/Header'
import { Footer } from '@/components/sections/Footer'
import { ServiceHero } from '@/components/sections/service/ServiceHero'
import { ContactSection } from '@/components/sections/ContactSection'
import { ServiceFaq } from '@/components/sections/service/ServiceFaq'
import { ServicesCta } from '@/components/sections/services/ServicesCta'
import { QUOTE_PAGE } from '@/data/contact'
import { content } from '@/lib/page-content'
import { HERO_PHOTOS } from '@/data/hero-photos'
import { setPagePath } from '@/lib/page-scope'
import { Main } from '@/components/ui/Main'

/**
 * Get a Quote — /quote/ (29 Sep 2026).
 *
 * The old WordPress URL, 301'd to /contact-us/ at launch and back as its own
 * page (Asim: "Two CTAs sitewide: Schedule a Pickup (/request-a-pickup/) and
 * Get a Quote (/quote/)"). Built from the Contact Us page's parts, as there
 * is no frame of its own: the same hero photo and the same form section with
 * its facility cards, the form in its 'quote' variant (see ContactForm).
 *
 * Title, description and H1 are the WordPress ones from data/url-map.csv
 * (CLAUDE.md rule 6), kept in QUOTE_PAGE in src/data/contact.ts.
 *
 * FORM_H: 100 above, the form column, and 100 below plus room for the ZIP
 * hint (see the note in src/app/contact-us/page.tsx). Re-measure with
 * `node scripts/measure-sections.mjs --route quote`.
 */
export const generateMetadata = () => pageMetadata({
  url: '/quote/',
  title: QUOTE_PAGE.seo.title,
  description: QUOTE_PAGE.seo.description,
})

const FORM_TOP = 610
const FORM_H = 1324
/* FAQ and the closing band, as on /contact-us/: the "Get a Quote form" frame
   (7465:8862, 28 Oct 2026) is the Contact Us page with the quote form in it. */
const FAQ_TOP = FORM_TOP + FORM_H
const FAQ_H = 715.52
const CTA_TOP = FAQ_TOP + FAQ_H
const CTA_H = 456
const FOOTER_TOP = CTA_TOP + CTA_H

export default async function QuotePage() {
  setPagePath('/quote/')
  const { QUOTE_PAGE: PAGE, FAQ, CTA } = await content('contact')
  return (
    <Canvas height={FOOTER_TOP + FOOTER_H}>
      <Header />
      <Main>
        <ServiceHero label="6365:1084" {...HERO_PHOTOS.contact} crumbs={PAGE.crumbs} h1={PAGE.h1} lead={PAGE.lead} />
        <ContactSection top={FORM_TOP} height={FORM_H} variant="quote" />
        <ServiceFaq
          top={FAQ_TOP} height={FAQ_H} listTop={276} label="7465:8998"
          eyebrow={FAQ.eyebrow}
          heading={FAQ.heading}
          lead={FAQ.lead}
          items={FAQ.items}
        />
        <ServicesCta top={CTA_TOP} label="7465:9011" content={CTA} />
      </Main>
      <Footer top={FOOTER_TOP} />
    </Canvas>
  )
}
