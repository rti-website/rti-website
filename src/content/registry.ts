import 'server-only'
import type { AddedSection } from '@/lib/content-patch'
import * as home from '@/data/home'
import * as about from '@/data/about'
import * as services from '@/data/services'
import * as whyChooseUs from '@/data/why-choose-us'
import * as dropoff from '@/data/dropoff'
import * as sustainability from '@/data/sustainability'
import * as certificationsPage from '@/data/certifications-page'
import * as caseStudies from '@/data/case-studies'
import * as complianceCenter from '@/data/compliance-center'
import * as contact from '@/data/contact'
import * as downloads from '@/data/downloads'
import * as faqs from '@/data/faqs'
import * as guides from '@/data/guides'
import * as resources from '@/data/resources'
import * as itad from '@/data/itad'
import * as locations from '@/data/locations'
import * as industries from '@/data/industries'
import * as blog from '@/data/blog'
import * as batteryRecycling from '@/data/battery-recycling'
import * as electronicsRecycling from '@/data/electronics-recycling'
import * as lightBulbs from '@/data/light-bulbs'
import * as ballasts from '@/data/ballasts'
import * as airbagRecycling from '@/data/airbag-recycling'
import * as tvRecycling from '@/data/tv-recycling'
import * as hardDriveDestruction from '@/data/hard-drive-destruction'
import * as paperShredding from '@/data/paper-shredding'
import * as offSiteShredding from '@/data/off-site-shredding'
import * as phoneShredding from '@/data/phone-shredding'
import * as mailInRecycling from '@/data/mail-in-recycling'
import * as electronicsRecyclingKit from '@/data/electronics-recycling-kit'
import * as indAutomotive from '@/data/industries/automotive-fleet'
import * as indEducation from '@/data/industries/education'
import * as indFinancial from '@/data/industries/financial-services-banking'
import * as indGovernment from '@/data/industries/government-municipal'
import * as indHealthcare from '@/data/industries/healthcare'
import * as indManufacturing from '@/data/industries/manufacturing-industrial'
import * as indRetail from '@/data/industries/retail-corporate-offices'
import { ANOKA } from '@/data/county-pages/anoka'
import { BENTON } from '@/data/county-pages/benton'
import { DAKOTA } from '@/data/county-pages/dakota'
import { HENNEPIN } from '@/data/county-pages/hennepin'
import { OLMSTED } from '@/data/county-pages/olmsted'
import { RAMSEY } from '@/data/county-pages/ramsey'
import { SCOTT } from '@/data/county-pages/scott'
import { WASHINGTON_MN } from '@/data/county-pages/washington-mn'
import { CALUMET } from '@/data/county-pages/calumet'
import { RACINE } from '@/data/county-pages/racine'
import { WASHINGTON_WI } from '@/data/county-pages/washington-wi'
import { BLAINE } from '@/data/county-pages/areas/blaine'
import { MILWAUKEE } from '@/data/county-pages/areas/milwaukee'
import { BATTERY_RECYCLING_MILWAUKEE } from '@/data/county-pages/areas/battery-recycling-milwaukee'
import { OAK_CREEK } from '@/data/county-pages/areas/oak-creek'
import { OCONOMOWOC_RECYCLING_CENTER } from '@/data/county-pages/areas/oconomowoc-recycling-center'
import { WAUKESHA_ELECTRONIC_RECYCLING } from '@/data/county-pages/areas/waukesha-electronic-recycling'
import { BATTERY_RECYCLING_WAUKESHA } from '@/data/county-pages/areas/battery-recycling-waukesha'
import { TV_RECYCLING_WAUKESHA } from '@/data/county-pages/areas/tv-recycling-waukesha'
import { APPLETON_ELECTRONIC_RECYCLING_CENTER } from '@/data/county-pages/areas/appleton-electronic-recycling-center'
import { MADISON } from '@/data/county-pages/areas/madison'
import { BATTERY_RECYCLING_APPLETON } from '@/data/county-pages/areas/battery-recycling-appleton'
import { BATTERY_RECYCLING_MADISON } from '@/data/county-pages/areas/battery-recycling-madison'
import { FLUORESCENT_BULB_RECYCLE_MADISON } from '@/data/county-pages/areas/fluorescent-bulb-recycle-madison'
import { BATTERY_RECYCLING_IN_MINNEAPOLIS } from '@/data/county-pages/areas/battery-recycling-in-minneapolis'
import { MAPLE_GROVE_RECYCLING_CENTER } from '@/data/county-pages/areas/maple-grove-recycling-center'
import { BULB_RECYCLE_MINNEAPOLIS } from '@/data/county-pages/areas/bulb-recycle-minneapolis'
import { BLOOMINGTON_RECYCLING_CENTER } from '@/data/county-pages/areas/bloomington-recycling-center'
import { ST_CLOUD_RECYCLING_CENTER } from '@/data/county-pages/areas/st-cloud-recycling-center'
import { PLYMOUTH_RECYCLING_CENTER } from '@/data/county-pages/areas/plymouth-recycling-center'
import { MINNETONKA_RECYCLING_CENTER } from '@/data/county-pages/areas/minnetonka-recycling-center'
import { COON_RAPIDS } from '@/data/county-pages/areas/coon-rapids'
import { BURNSVILLE_RECYCLING_CENTER } from '@/data/county-pages/areas/burnsville-recycling-center'
import { ELECTRONIC_RECYCLING_DULUTH } from '@/data/county-pages/areas/electronic-recycling-duluth'
import { SHREDDING_MINNESOTA } from '@/data/county-pages/areas/shredding-minnesota'
import { SHREDDING_ST_PAUL } from '@/data/county-pages/areas/shredding-st-paul'
import { SHREDDING_GREEN_BAY } from '@/data/county-pages/areas/shredding-green-bay'
import { GREENWOOD_INDIANA } from '@/data/county-pages/areas/greenwood-indiana'
import { BULB_RECYCLE_MILWAUKEE } from '@/data/county-pages/areas/bulb-recycle-milwaukee'
import { OCALA_FLORIDA } from '@/data/county-pages/areas/ocala-florida'
import { KENNESAW_GEORGIA } from '@/data/county-pages/areas/kennesaw-georgia'
import { WILLIAMSTON_SOUTH_CAROLINA } from '@/data/county-pages/areas/williamston-south-carolina'
import { JOHNSON_CITY_BUFFALO_TENNESSEE } from '@/data/county-pages/areas/johnson-city-buffalo-tennessee'
import { TV_RECYCLING_APPLETON } from '@/data/county-pages/areas/tv-recycling-appleton'
import { EDINA_RECYCLING_SERVICES } from '@/data/county-pages/areas/edina-recycling-services'
import { SHREDDING_DULUTH } from '@/data/county-pages/areas/shredding-duluth'
import { PHOENIX_ARIZONA } from '@/data/county-pages/areas/phoenix-arizona'
import { LAKEVILLE_RECYCLING_CENTER } from '@/data/county-pages/areas/lakeville-recycling-center'
import { BATTERY_RECYCLING_ST_PAUL } from '@/data/county-pages/areas/battery-recycling-st-paul'
import { GREEN_BAY_RECYCLING } from '@/data/county-pages/areas/green-bay-recycling'
import { FORT_WORTH_TEXAS } from '@/data/county-pages/areas/fort-worth-texas'
import { EAST_BETHEL } from '@/data/county-pages/areas/east-bethel'
import { COMPUTER_RECYCLING_MADISON } from '@/data/county-pages/areas/computer-recycling-madison'
import { MINNEAPOLIS } from '@/data/county-pages/areas/minneapolis'
import { BATTERY_RECYCLING_GREEN_BAY } from '@/data/county-pages/areas/battery-recycling-green-bay'
import { SHREDDING_WAUKESHA } from '@/data/county-pages/areas/shredding-waukesha'
import { NEW_BERLIN_RECYCLING_CENTER } from '@/data/county-pages/areas/new-berlin-recycling-center'
import { SHEBOYGAN } from '@/data/county-pages/areas/sheboygan'
import { TV_RECYCLING_GREEN_BAY } from '@/data/county-pages/areas/tv-recycling-green-bay'
import { FOND_DU_LAC_RECYCLING } from '@/data/county-pages/areas/fond-du-lac-recycling'
import { APPLETON_RECYCLING } from '@/data/county-pages/areas/appleton-recycling'
import { ROSEVILLE } from '@/data/county-pages/areas/roseville'
import { ELECTRONIC_RECYCLING_IN_WOODBURY } from '@/data/county-pages/areas/electronic-recycling-in-woodbury'
import { BROOKLYN_PARK_RECYCLING_CENTER } from '@/data/county-pages/areas/brooklyn-park-recycling-center'
import { SHREDDING_WISCONSIN } from '@/data/county-pages/areas/shredding-wisconsin'
import { LEWISBURG_TENNESSEE } from '@/data/county-pages/areas/lewisburg-tennessee'
import { RECYCLING_KITS_OHIO } from '@/data/county-pages/areas/recycling-kits'
import { RECYCLING_KITS_FLORIDA } from '@/data/county-pages/areas/recycling-kits'
import { ONTARIO_CALIFORNIA } from '@/data/county-pages/areas/ontario-california'
import { SHREDDING_RACINE } from '@/data/county-pages/areas/shredding-racine'
import { SHREDDING_APPLETON } from '@/data/county-pages/areas/shredding-appleton'
import { ROSEVILLE_ELECTRONIC_RECYCLING } from '@/data/county-pages/areas/roseville-electronic-recycling'
import { COMPUTER_RECYCLE_MINNEAPOLIS } from '@/data/county-pages/areas/computer-recycle-minneapolis'
import { MADISON_ELECTRONIC_RECYCLING } from '@/data/county-pages/areas/madison-electronic-recycling'
import { ELECTRONIC_RECYCLING_MADISON } from '@/data/county-pages/areas/electronic-recycling-madison'
import { ELECTRONIC_RECYCLING_APPLETON } from '@/data/county-pages/areas/electronic-recycling-appleton'
import { ELECTRONICS_RECYCLING_GREEN_BAY } from '@/data/county-pages/areas/electronics-recycling-green-bay'
import { ELECTRONIC_RECYCLING_GREEN_BAY } from '@/data/county-pages/areas/electronic-recycling-green-bay'
import { TV_RECYCLING_MADISON } from '@/data/county-pages/areas/tv-recycling-madison'
import { RICHFIELD_RECYCLING_SERVICES } from '@/data/county-pages/areas/richfield-recycling-services'
import { MINNEAPOLIS_RECYCLING_CENTER } from '@/data/county-pages/areas/minneapolis-recycling-center'
import { SHREDDING_MILWAUKEE } from '@/data/county-pages/areas/shredding-milwaukee'
import { SHREDDING_MADISON } from '@/data/county-pages/areas/shredding-madison'
import { SHREDDING_DES_MOINES } from '@/data/county-pages/areas/shredding-des-moines'
import { TV_RECYCLING_DES_MOINES } from '@/data/county-pages/areas/tv-recycling-des-moines'
import { COMPUTER_RECYCLE_DES_MOINES } from '@/data/county-pages/areas/computer-recycle-des-moines'
import { ELECTRONIC_RECYCLING_DES_MOINES } from '@/data/county-pages/areas/electronic-recycling-des-moines'
import { COMPUTER_RECYCLE_MILWAUKEE } from '@/data/county-pages/areas/computer-recycle-milwaukee'
import { TV_RECYCLING_MILWAUKEE } from '@/data/county-pages/areas/tv-recycling-milwaukee'
import { LANDING_WISCONSIN_BATTERY_RECYCLING } from '@/data/landing-pages/wisconsin-battery-recycling'
import { LANDING_WISCONSIN_ELECTRONIC_RECYCLE } from '@/data/landing-pages/wisconsin-electronic-recycle'
import { LANDING_WISCONSIN_LIGHT_BULBS } from '@/data/landing-pages/wisconsin-light-bulbs'
import { LANDING_MINNESOTA_BATTERY_RECYCLING } from '@/data/landing-pages/minnesota-battery-recycling'
import { LANDING_MINNESOTA_ELECTRONIC_RECYCLE } from '@/data/landing-pages/minnesota-electronic-recycle'
import { LANDING_MINNESOTA_LIGHT_BULBS } from '@/data/landing-pages/minnesota-light-bulbs'
import { LANDING_CHICAGO_BATTERY_RECYCLING } from '@/data/landing-pages/chicago-battery-recycling'
import { LANDING_CHICAGO_ELECTRONIC_RECYCLE } from '@/data/landing-pages/chicago-electronic-recycle'
import { LANDING_CHICAGO_LIGHT_BULBS } from '@/data/landing-pages/chicago-light-bulbs'
import { LANDING_MINNESOTA_UNIVERSAL_WASTE } from '@/data/landing-pages/minnesota-universal-waste-recycling'
import { LANDING_WISCONSIN_UNIVERSAL_WASTE } from '@/data/landing-pages/wisconsin-universal-waste-recycling'
import { LANDING_CHICAGO_UNIVERSAL_WASTE } from '@/data/landing-pages/chicago-universal-waste-recycling'
import { BLAINE_ELECTRONIC_RECYCLING } from '@/data/local-pages/blaine-electronic-recycling'
import { BLAINE_BATTERY_RECYCLING } from '@/data/local-pages/blaine-battery-recycling'
import { BLAINE_LIGHT_BULB_RECYCLING } from '@/data/local-pages/blaine-light-bulb-recycling'
import { BLAINE_BALLAST_RECYCLING } from '@/data/local-pages/blaine-ballast-recycling'
import { BLAINE_PAPER_SHREDDING } from '@/data/local-pages/blaine-paper-shredding'
import { BLAINE_PHONE_SHREDDING } from '@/data/local-pages/blaine-phone-shredding'
import { BLAINE_OFF_SITE_SHREDDING } from '@/data/local-pages/blaine-off-site-shredding'
import { BLAINE_HARD_DRIVE_DESTRUCTION } from '@/data/local-pages/blaine-hard-drive-destruction'
import { BLAINE_TELEVISION_RECYCLING } from '@/data/local-pages/blaine-television-recycling'
import { BLAINE_AIRBAG_RECYCLING } from '@/data/local-pages/blaine-airbag-recycling'
import { PHOENIX_ELECTRONIC_RECYCLING } from '@/data/local-pages/phoenix-electronic-recycling'
import { PHOENIX_BATTERY_RECYCLING } from '@/data/local-pages/phoenix-battery-recycling'
import { PHOENIX_LIGHT_BULB_RECYCLING } from '@/data/local-pages/phoenix-light-bulb-recycling'
import { PHOENIX_BALLAST_RECYCLING } from '@/data/local-pages/phoenix-ballast-recycling'
import { LEWISBURG_ELECTRONIC_RECYCLING } from '@/data/local-pages/lewisburg-electronic-recycling'
import { LEWISBURG_BATTERY_RECYCLING } from '@/data/local-pages/lewisburg-battery-recycling'
import { LEWISBURG_LIGHT_BULB_RECYCLING } from '@/data/local-pages/lewisburg-light-bulb-recycling'
import { LEWISBURG_BALLAST_RECYCLING } from '@/data/local-pages/lewisburg-ballast-recycling'
import { OCALA_ELECTRONIC_RECYCLING } from '@/data/local-pages/ocala-electronic-recycling'
import { OCALA_BATTERY_RECYCLING } from '@/data/local-pages/ocala-battery-recycling'
import { OCALA_LIGHT_BULB_RECYCLING } from '@/data/local-pages/ocala-light-bulb-recycling'
import { OCALA_BALLAST_RECYCLING } from '@/data/local-pages/ocala-ballast-recycling'
import { GREENWOOD_ELECTRONIC_RECYCLING } from '@/data/local-pages/greenwood-electronic-recycling'
import { GREENWOOD_BATTERY_RECYCLING } from '@/data/local-pages/greenwood-battery-recycling'
import { GREENWOOD_LIGHT_BULB_RECYCLING } from '@/data/local-pages/greenwood-light-bulb-recycling'
import { ONTARIO_ELECTRONIC_RECYCLING } from '@/data/local-pages/ontario-electronic-recycling'
import { ONTARIO_BATTERY_RECYCLING } from '@/data/local-pages/ontario-battery-recycling'
import { ONTARIO_LIGHT_BULB_RECYCLING } from '@/data/local-pages/ontario-light-bulb-recycling'
import { ONTARIO_BALLAST_RECYCLING } from '@/data/local-pages/ontario-ballast-recycling'
import { NEW_BERLIN_ELECTRONIC_RECYCLING } from '@/data/local-pages/new-berlin-electronic-recycling'
import { NEW_BERLIN_BATTERY_RECYCLING } from '@/data/local-pages/new-berlin-battery-recycling'
import { NEW_BERLIN_LIGHT_BULB_RECYCLING } from '@/data/local-pages/new-berlin-light-bulb-recycling'
import { NEW_BERLIN_BALLAST_RECYCLING } from '@/data/local-pages/new-berlin-ballast-recycling'
import { NEW_BERLIN_AIRBAG_RECYCLING } from '@/data/local-pages/new-berlin-airbag-recycling'
import { NEW_BERLIN_PAPER_SHREDDING } from '@/data/local-pages/new-berlin-paper-shredding'
import { NEW_BERLIN_PHONE_SHREDDING } from '@/data/local-pages/new-berlin-phone-shredding'
import { NEW_BERLIN_TELEVISION_RECYCLING } from '@/data/local-pages/new-berlin-television-recycling'
import { KENNESAW_ELECTRONIC_RECYCLING } from '@/data/local-pages/kennesaw-electronic-recycling'
import { KENNESAW_BATTERY_RECYCLING } from '@/data/local-pages/kennesaw-battery-recycling'
import { KENNESAW_LIGHT_BULB_RECYCLING } from '@/data/local-pages/kennesaw-light-bulb-recycling'
import { KENNESAW_BALLAST_RECYCLING } from '@/data/local-pages/kennesaw-ballast-recycling'
import { WILLIAMSTON_ELECTRONIC_RECYCLING } from '@/data/local-pages/williamston-electronic-recycling'
import { WILLIAMSTON_BATTERY_RECYCLING } from '@/data/local-pages/williamston-battery-recycling'
import { WILLIAMSTON_LIGHT_BULB_RECYCLING } from '@/data/local-pages/williamston-light-bulb-recycling'
import { WILLIAMSTON_BALLAST_RECYCLING } from '@/data/local-pages/williamston-ballast-recycling'
import { FORT_WORTH_ELECTRONIC_RECYCLING } from '@/data/local-pages/fort-worth-electronic-recycling'
import { FORT_WORTH_BATTERY_RECYCLING } from '@/data/local-pages/fort-worth-battery-recycling'
import { FORT_WORTH_LIGHT_BULB_RECYCLING } from '@/data/local-pages/fort-worth-light-bulb-recycling'
import { FORT_WORTH_BALLAST_RECYCLING } from '@/data/local-pages/fort-worth-ballast-recycling'
import { CHICAGO_BALLAST_RECYCLING } from '@/data/local-pages/chicago-ballast-recycling'
import { CHICAGO_BATTERY_RECYCLING } from '@/data/local-pages/chicago-battery-recycling'
import { CHICAGO_HARD_DRIVE_DESTRUCTION } from '@/data/local-pages/chicago-hard-drive-destruction'
import { CHICAGO_LIGHT_BULB_RECYCLING } from '@/data/local-pages/chicago-light-bulb-recycling'
import { CHICAGO_OFF_SITE_SHREDDING } from '@/data/local-pages/chicago-off-site-shredding'
import { CHICAGO_PAPER_SHREDDING } from '@/data/local-pages/chicago-paper-shredding'
import { CHICAGO_PHONE_SHREDDING } from '@/data/local-pages/chicago-phone-shredding'
import { CHICAGO_TV_RECYCLING } from '@/data/local-pages/chicago-tv-recycling'
import { CHICAGO_ELECTRONIC_RECYCLING } from '@/data/local-pages/chicago-electronic-recycling'
import * as facilities from '@/data/facilities'
import { ARIZONA_HUB, CALIFORNIA_HUB, FLORIDA_HUB, GEORGIA_HUB, INDIANA_HUB, SOUTH_CAROLINA_HUB, TENNESSEE_HUB, TEXAS_HUB } from '@/data/state-hubs'
import * as certifications from '@/data/certifications'
import * as nav from '@/lib/nav'
import * as siteFooter from '@/data/site-footer'
import * as emails from '@/data/emails'
import * as notFound from '@/data/not-found'
import * as countyShared from '@/data/county-pages/shared'
import { DIRECTORY_COPY } from '@/data/county-pages/directory'
import { mdxDoc } from './mdx-docs'

/**
 * EVERY DOCUMENT ADMIN -> PAGES CAN EDIT (27 Sep 2026).
 *
 * A document is a set of copy the admin edits in one go: usually a page
 * (one src/data module), sometimes part of a module (one state landing
 * page), sometimes a block many pages share (facilities, the footer).
 * `data()` returns its DEFAULTS, the objects in src/data as the developers
 * wrote them; src/lib/page-content.ts lays the published (or, in preview,
 * the draft) patch over them.
 *
 * TO MAKE A NEW PAGE EDITABLE: add its entry here, and in each component that
 * renders its copy read it with `await content('<key>')` instead of importing
 * the constant. `npm run check:pages` then shows which fields render.
 *
 * `mod()` takes a whole module, minus what is not copy: functions, types,
 * SEO (edited in the SEO desk), TODO notes, URLs, and exports derived from
 * another document (list them in `omit`; the component derives them from
 * the source document instead, so an edit there reaches it).
 *
 * `urls` are where the copy shows: the first is where Preview opens.
 */

export type Group = 'Main pages' | 'Service pages' | 'Industry pages' | 'State landing pages' | 'Location pages' | 'Legal and other pages' | 'Shared blocks'

type Doc = {
  title: string
  group: Group
  urls: string[]
  data: () => unknown
  /** One line under the title in the list. */
  note?: string
  /**
   * Pages this document builds that get a row of their own in the list (1 Oct
   * 2026, Asim: the Wisconsin facility page "is not available in the pages").
   * Each row opens this same document, previewing that page, and the page's
   * title and description are edited here (SEO_OWNER).
   */
  pages?: { title: string; url: string; group: Group; note?: string }[]
}

const SKIP = /(SEO|TODO|^URL$|_START$)/i

/** A module's data exports, minus `omit` and anything that is not copy. */
function mod<M extends object>(m: M, omit: string[] = []): () => M {
  return () => {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(m)) {
      if (typeof v === 'function' || v === undefined || SKIP.test(k) || omit.includes(k)) continue
      out[k] = v
    }
    return out as M
  }
}
const one = <T,>(v: T) => () => v
const MD_NOTE = 'Text is Markdown: ## starts a heading, **bold**, - starts a list item, [words](/link/) is a link.'

export const DOCS = {
  /* ---------------------------------------------------------- main pages -- */
  home: { title: 'Homepage', group: 'Main pages', urls: ['/', '/light-bulbs/'], data: mod(home),
    note: 'Service tabs come from "Services page", case study text from "Case Studies", certifications from "Certifications (shared)". The Client\'s Stories band and the closing call to action also show on the service pages and Resources.' },
  about: { title: 'About Us', group: 'Main pages', urls: ['/about-us-commercial-recycling-solutions/'], data: mod(about) },
  services: { title: 'Services page', group: 'Main pages', urls: ['/services/', '/', '/light-bulbs/'], data: mod(services),
    note: 'The service cards here also fill the homepage service tabs and the Services menu. "Service page text" is the shared labels on every service page (breadcrumb, location picker, FAQ heading).' },
  'why-choose-us': { title: 'Why Choose Us', group: 'Main pages', urls: ['/why-choose-us/'], data: mod(whyChooseUs) },
  dropoff: { title: 'Drop-off Locations', group: 'Main pages', urls: ['/dropoff/'], data: mod(dropoff, ['SEO']) },
  sustainability: { title: 'Sustainability', group: 'Main pages', urls: ['/sustainability/'], data: mod(sustainability) },
  'certifications-page': { title: 'Certifications page', group: 'Main pages', urls: ['/certifications/'], data: mod(certificationsPage) },
  'case-studies': { title: 'Case Studies', group: 'Main pages', urls: ['/case-studies/', '/'], data: mod(caseStudies, ['COMPLIANCE_CASE_IDS']),
    note: 'The case study cards also show on the homepage and the Compliance Center.' },
  'compliance-center': { title: 'Compliance Center', group: 'Main pages', urls: ['/compliance-center/'], data: mod(complianceCenter) },
  contact: { title: 'Contact Us', group: 'Main pages', urls: ['/contact-us/', '/', '/quote/', '/request-a-pickup/'], data: mod(contact),
    note: 'The form (labels, options, messages) and facility cards. The service and location options also feed the homepage quote picker; the facility cards also show in the footer.',
    pages: [
      { title: 'Get a Quote', url: '/quote/', group: 'Main pages', note: 'Built from the Contact Us copy (the form and facility cards); opens that document, previewing this page.' },
      { title: 'Schedule a Pickup', url: '/request-a-pickup/', group: 'Main pages', note: 'Built from the Contact Us copy (the form and facility cards); opens that document, previewing this page.' },
    ] },
  downloads: { title: 'Downloads', group: 'Main pages', urls: ['/downloads/'], data: mod(downloads) },
  faqs: { title: 'FAQs', group: 'Main pages', urls: ['/faqs/'], data: mod(faqs, ['ALL_FAQS']) },
  guides: { title: 'ITAD Recycling Guides', group: 'Main pages', urls: ['/itad-recycling-guides/'], data: mod(guides) },
  resources: { title: 'Resources', group: 'Main pages', urls: ['/resources/'], data: mod(resources),
    note: 'Its guide and article cards also fill the Related Articles band under every blog post.' },
  itad: { title: 'IT Asset Disposition', group: 'Main pages', urls: ['/it-asset-disposition/'], data: mod(itad) },
  locations: { title: 'All Locations', group: 'Main pages', urls: ['/all-locations/'], data: mod(locations) },
  industries: { title: 'Industries', group: 'Main pages', urls: ['/industries/'], data: mod(industries) },
  blog: { title: 'Blog page', group: 'Main pages', urls: ['/blog/'], data: mod(blog, ['ARTICLES']),
    note: 'The heading, intro and newsletter box, and the Related Articles heading under every post. Posts themselves are edited under All Posts.' },

  /* ------------------------------------------------------- service pages -- */
  'battery-recycling': { title: 'Battery Recycling', group: 'Service pages', urls: ['/battery-recycling/'], data: one({ CONTENT: batteryRecycling.CONTENT }) },
  'electronics-recycling': { title: 'Electronic Recycling', group: 'Service pages', urls: ['/electronic-recycle/'], data: one({ CONTENT: electronicsRecycling.CONTENT }) },
  'light-bulbs': { title: 'Light Bulb Recycling', group: 'Service pages', urls: ['/light-bulbs/'], data: mod(lightBulbs) },
  ballasts: { title: 'Ballast Recycling', group: 'Service pages', urls: ['/ballasts/'], data: mod(ballasts) },
  'airbag-recycling': { title: 'Airbag Recycling', group: 'Service pages', urls: ['/airbag-recycling/'], data: mod(airbagRecycling) },
  'tv-recycling': { title: 'TV Recycling', group: 'Service pages', urls: ['/tv-recycling/'], data: mod(tvRecycling) },
  'hard-drive-destruction': { title: 'Hard Drive Destruction', group: 'Service pages', urls: ['/hard-drive-destruction-services/'], data: mod(hardDriveDestruction) },
  'paper-shredding': { title: 'Paper Shredding', group: 'Service pages', urls: ['/paper-shredding-services/'], data: mod(paperShredding) },
  'off-site-shredding': { title: 'On-Site & Off-Site Shredding', group: 'Service pages', urls: ['/off-site-shredding/'], data: mod(offSiteShredding) },
  'phone-shredding': { title: 'Phone Shredding', group: 'Service pages', urls: ['/phone-shredding-service/'], data: mod(phoneShredding) },
  'mail-in-recycling': { title: 'Mail-In Recycling', group: 'Service pages', urls: ['/mail-in-recycling/'], data: mod(mailInRecycling) },
  'electronics-recycling-kit': { title: 'Electronics Recycling Kit', group: 'Service pages', urls: ['/electronics-recycling-kit/'], data: mod(electronicsRecyclingKit) },

  /* ------------------------------------------------------ industry pages -- */
  'industries/automotive-fleet': { title: 'Automotive & Fleet', group: 'Industry pages', urls: ['/industries/automotive-fleet/'], data: mod(indAutomotive) },
  'industries/education': { title: 'Education', group: 'Industry pages', urls: ['/industries/education/'], data: mod(indEducation) },
  'industries/financial-services-banking': { title: 'Financial Services & Banking', group: 'Industry pages', urls: ['/industries/financial-services-banking/'], data: mod(indFinancial) },
  'industries/government-municipal': { title: 'Government & Municipal', group: 'Industry pages', urls: ['/industries/government-municipal/'], data: mod(indGovernment) },
  'industries/healthcare': { title: 'Healthcare', group: 'Industry pages', urls: ['/industries/healthcare/'], data: mod(indHealthcare) },
  'industries/manufacturing-industrial': { title: 'Manufacturing & Industrial', group: 'Industry pages', urls: ['/industries/manufacturing-industrial/'], data: mod(indManufacturing) },
  'industries/retail-corporate-offices': { title: 'Retail & Corporate Offices', group: 'Industry pages', urls: ['/industries/retail-corporate-offices/'], data: mod(indRetail) },

  /* ------------------------------------------------- state landing pages -- */

  /* ------------------------------------------------------ location pages -- */
  /* The seven state hubs (14 Oct 2026, src/data/state-hubs.ts). */
  'hub/arizona': { title: 'Arizona (state page)', group: 'Location pages', urls: [ARIZONA_HUB.url], data: one(ARIZONA_HUB) },
  'hub/california': { title: 'California (state page)', group: 'Location pages', urls: [CALIFORNIA_HUB.url], data: one(CALIFORNIA_HUB) },
  'hub/florida': { title: 'Florida (state page)', group: 'Location pages', urls: [FLORIDA_HUB.url], data: one(FLORIDA_HUB) },
  'hub/georgia': { title: 'Georgia (state page)', group: 'Location pages', urls: [GEORGIA_HUB.url], data: one(GEORGIA_HUB) },
  'hub/south-carolina': { title: 'South Carolina (state page)', group: 'Location pages', urls: [SOUTH_CAROLINA_HUB.url], data: one(SOUTH_CAROLINA_HUB) },
  'hub/indiana': { title: 'Indiana (state page)', group: 'Location pages', urls: [INDIANA_HUB.url], data: one(INDIANA_HUB) },
  'hub/tennessee': { title: 'Tennessee (state page)', group: 'Location pages', urls: [TENNESSEE_HUB.url], data: one(TENNESSEE_HUB) },
  'hub/texas': { title: 'Texas (state page)', group: 'Location pages', urls: [TEXAS_HUB.url], data: one(TEXAS_HUB) },
  /* Chicago, Blaine and New Berlin: reached by URL and from ads, not from
     the menus. ("City pages" until 27 Sep 2026.) */
  /* The county pages (29 Sep 2026): the Items We Accept pills, service cards
     and CTA banner are shared (src/data/county-pages/shared.ts) and not here. */
  'county/anoka': { title: 'Anoka County Recycling Center', group: 'Location pages', urls: [ANOKA.url], data: one(ANOKA) },
  'county/benton': { title: 'Benton County Recycling', group: 'Location pages', urls: [BENTON.url], data: one(BENTON) },
  'county/dakota': { title: 'Dakota County Recycling Center', group: 'Location pages', urls: [DAKOTA.url], data: one(DAKOTA) },
  'county/hennepin': { title: 'Hennepin County Recycling Center', group: 'Location pages', urls: [HENNEPIN.url], data: one(HENNEPIN) },
  'county/olmsted': { title: 'Olmsted County Recycling Center', group: 'Location pages', urls: [OLMSTED.url], data: one(OLMSTED) },
  'county/ramsey': { title: 'Ramsey Recycling (Ramsey County)', group: 'Location pages', urls: [RAMSEY.url], data: one(RAMSEY) },
  'county/scott': { title: 'Scott County Recycling', group: 'Location pages', urls: [SCOTT.url], data: one(SCOTT) },
  'county/washington-mn': { title: 'Washington County Recycling Center, MN', group: 'Location pages', urls: [WASHINGTON_MN.url], data: one(WASHINGTON_MN) },
  'county/calumet': { title: 'Calumet County Recycling Center', group: 'Location pages', urls: [CALUMET.url], data: one(CALUMET) },
  'county/racine': { title: 'Racine County Recycling Center', group: 'Location pages', urls: [RACINE.url], data: one(RACINE) },
  'county/washington-wi': { title: 'Washington County Recycling Center, WI', group: 'Location pages', urls: [WASHINGTON_WI.url], data: one(WASHINGTON_WI) },
  /* The area pages (29 Sep 2026): the old location pages back at their own
     URLs on the county template (src/data/county-pages/areas/). */
  'area/blaine': { title: "Blaine Recycling", group: 'Location pages', urls: [BLAINE.url], data: one(BLAINE) },
  'area/milwaukee': { title: "Recycling Center in Milwaukee", group: 'Location pages', urls: [MILWAUKEE.url], data: one(MILWAUKEE) },
  'area/battery-recycling-milwaukee': { title: "Non-Hazardous Battery Recycling Milwaukee", group: 'Location pages', urls: [BATTERY_RECYCLING_MILWAUKEE.url], data: one(BATTERY_RECYCLING_MILWAUKEE) },
  'area/oak-creek': { title: "Oak Creek Recycling Center", group: 'Location pages', urls: [OAK_CREEK.url], data: one(OAK_CREEK) },
  'local/minnesota-blaine-electronic-recycling': { title: "Electronics Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_ELECTRONIC_RECYCLING.url], data: one(BLAINE_ELECTRONIC_RECYCLING) },
  'local/minnesota-blaine-battery-recycling': { title: "Battery Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_BATTERY_RECYCLING.url], data: one(BLAINE_BATTERY_RECYCLING) },
  'local/minnesota-blaine-light-bulb-recycling': { title: "Light Bulb Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_LIGHT_BULB_RECYCLING.url], data: one(BLAINE_LIGHT_BULB_RECYCLING) },
  'local/minnesota-blaine-ballast-recycling': { title: "Ballast Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_BALLAST_RECYCLING.url], data: one(BLAINE_BALLAST_RECYCLING) },
  'local/minnesota-blaine-paper-shredding': { title: "Secure Paper Shredding in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_PAPER_SHREDDING.url], data: one(BLAINE_PAPER_SHREDDING) },
  'local/minnesota-blaine-phone-shredding': { title: "Secure Phone Shredding in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_PHONE_SHREDDING.url], data: one(BLAINE_PHONE_SHREDDING) },
  'local/minnesota-blaine-off-site-shredding': { title: "Off-Site Shredding in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_OFF_SITE_SHREDDING.url], data: one(BLAINE_OFF_SITE_SHREDDING) },
  'local/minnesota-blaine-hard-drive-destruction': { title: "Hard Drive Destruction in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_HARD_DRIVE_DESTRUCTION.url], data: one(BLAINE_HARD_DRIVE_DESTRUCTION) },
  'local/minnesota-blaine-television-recycling': { title: "TV Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_TELEVISION_RECYCLING.url], data: one(BLAINE_TELEVISION_RECYCLING) },
  'local/minnesota-blaine-airbag-recycling': { title: "Airbag Recycling in Blaine, Minnesota", group: 'Location pages', urls: [BLAINE_AIRBAG_RECYCLING.url], data: one(BLAINE_AIRBAG_RECYCLING) },
  'local/arizona-phoenix-electronic-recycling': { title: "Electronics Recycling in Phoenix, AZ", group: 'Location pages', urls: [PHOENIX_ELECTRONIC_RECYCLING.url], data: one(PHOENIX_ELECTRONIC_RECYCLING) },
  'local/arizona-phoenix-battery-recycling': { title: "Battery Recycling in Phoenix, AZ", group: 'Location pages', urls: [PHOENIX_BATTERY_RECYCLING.url], data: one(PHOENIX_BATTERY_RECYCLING) },
  'local/arizona-phoenix-light-bulb-recycling': { title: "Light Bulb Recycling in Phoenix, AZ", group: 'Location pages', urls: [PHOENIX_LIGHT_BULB_RECYCLING.url], data: one(PHOENIX_LIGHT_BULB_RECYCLING) },
  'local/arizona-phoenix-ballast-recycling': { title: "Ballast Recycling in Phoenix, AZ", group: 'Location pages', urls: [PHOENIX_BALLAST_RECYCLING.url], data: one(PHOENIX_BALLAST_RECYCLING) },
  'local/tennessee-lewisburg-electronic-recycling': { title: "Electronics Recycling in Tennessee (Lewisburg)", group: 'Location pages', urls: [LEWISBURG_ELECTRONIC_RECYCLING.url], data: one(LEWISBURG_ELECTRONIC_RECYCLING) },
  'local/tennessee-lewisburg-battery-recycling': { title: "Battery Recycling in Tennessee (Lewisburg)", group: 'Location pages', urls: [LEWISBURG_BATTERY_RECYCLING.url], data: one(LEWISBURG_BATTERY_RECYCLING) },
  'local/tennessee-lewisburg-light-bulb-recycling': { title: "Light Bulb Recycling in Lewisburg, TN", group: 'Location pages', urls: [LEWISBURG_LIGHT_BULB_RECYCLING.url], data: one(LEWISBURG_LIGHT_BULB_RECYCLING) },
  'local/tennessee-lewisburg-ballast-recycling': { title: "Ballast Recycling in Tennessee (Lewisburg)", group: 'Location pages', urls: [LEWISBURG_BALLAST_RECYCLING.url], data: one(LEWISBURG_BALLAST_RECYCLING) },
  'local/florida-ocala-electronic-recycling': { title: "Electronics Recycling in Ocala, FL", group: 'Location pages', urls: [OCALA_ELECTRONIC_RECYCLING.url], data: one(OCALA_ELECTRONIC_RECYCLING) },
  'local/florida-ocala-battery-recycling': { title: "Battery Recycling in Ocala, FL", group: 'Location pages', urls: [OCALA_BATTERY_RECYCLING.url], data: one(OCALA_BATTERY_RECYCLING) },
  'local/florida-ocala-light-bulb-recycling': { title: "Light Bulb Recycling in Ocala, FL", group: 'Location pages', urls: [OCALA_LIGHT_BULB_RECYCLING.url], data: one(OCALA_LIGHT_BULB_RECYCLING) },
  'local/florida-ocala-ballast-recycling': { title: "Ballast Recycling in Ocala, FL", group: 'Location pages', urls: [OCALA_BALLAST_RECYCLING.url], data: one(OCALA_BALLAST_RECYCLING) },
  'local/indiana-greenwood-electronic-recycling': { title: "Electronics Recycling in Greenwood, IN", group: 'Location pages', urls: [GREENWOOD_ELECTRONIC_RECYCLING.url], data: one(GREENWOOD_ELECTRONIC_RECYCLING) },
  'local/indiana-greenwood-battery-recycling': { title: "Battery Recycling in Greenwood, IN", group: 'Location pages', urls: [GREENWOOD_BATTERY_RECYCLING.url], data: one(GREENWOOD_BATTERY_RECYCLING) },
  'local/indiana-greenwood-light-bulb-recycling': { title: "Light Bulb Recycling in Greenwood, IN", group: 'Location pages', urls: [GREENWOOD_LIGHT_BULB_RECYCLING.url], data: one(GREENWOOD_LIGHT_BULB_RECYCLING) },
  'local/california-ontario-electronic-recycling': { title: "Electronics Recycling in Ontario, CA", group: 'Location pages', urls: [ONTARIO_ELECTRONIC_RECYCLING.url], data: one(ONTARIO_ELECTRONIC_RECYCLING) },
  'local/california-ontario-battery-recycling': { title: "Battery Recycling in Ontario, CA", group: 'Location pages', urls: [ONTARIO_BATTERY_RECYCLING.url], data: one(ONTARIO_BATTERY_RECYCLING) },
  'local/california-ontario-light-bulb-recycling': { title: "Light Bulb Recycling in Ontario, CA", group: 'Location pages', urls: [ONTARIO_LIGHT_BULB_RECYCLING.url], data: one(ONTARIO_LIGHT_BULB_RECYCLING) },
  'local/california-ontario-ballast-recycling': { title: "Ballast Recycling in Ontario, CA", group: 'Location pages', urls: [ONTARIO_BALLAST_RECYCLING.url], data: one(ONTARIO_BALLAST_RECYCLING) },
  'local/wisconsin-new-berlin-electronic-recycling': { title: "Electronics Recycling in New Berlin, Wisconsin", group: 'Location pages', urls: [NEW_BERLIN_ELECTRONIC_RECYCLING.url], data: one(NEW_BERLIN_ELECTRONIC_RECYCLING) },
  'local/wisconsin-new-berlin-battery-recycling': { title: "Battery Recycling in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_BATTERY_RECYCLING.url], data: one(NEW_BERLIN_BATTERY_RECYCLING) },
  'local/wisconsin-new-berlin-light-bulb-recycling': { title: "Light Bulb Recycling in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_LIGHT_BULB_RECYCLING.url], data: one(NEW_BERLIN_LIGHT_BULB_RECYCLING) },
  'local/wisconsin-new-berlin-ballast-recycling': { title: "Ballast Recycling in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_BALLAST_RECYCLING.url], data: one(NEW_BERLIN_BALLAST_RECYCLING) },
  'local/wisconsin-new-berlin-airbag-recycling': { title: "Airbag Recycling in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_AIRBAG_RECYCLING.url], data: one(NEW_BERLIN_AIRBAG_RECYCLING) },
  'local/wisconsin-new-berlin-paper-shredding': { title: "Paper Shredding in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_PAPER_SHREDDING.url], data: one(NEW_BERLIN_PAPER_SHREDDING) },
  'local/wisconsin-new-berlin-phone-shredding': { title: "Phone Shredding in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_PHONE_SHREDDING.url], data: one(NEW_BERLIN_PHONE_SHREDDING) },
  'local/wisconsin-new-berlin-television-recycling': { title: "TV Recycling in New Berlin, WI", group: 'Location pages', urls: [NEW_BERLIN_TELEVISION_RECYCLING.url], data: one(NEW_BERLIN_TELEVISION_RECYCLING) },
  'local/georgia-kennesaw-electronic-recycling': { title: "Electronics Recycling in Kennesaw, GA", group: 'Location pages', urls: [KENNESAW_ELECTRONIC_RECYCLING.url], data: one(KENNESAW_ELECTRONIC_RECYCLING) },
  'local/georgia-kennesaw-battery-recycling': { title: "Battery Recycling in Kennesaw, GA", group: 'Location pages', urls: [KENNESAW_BATTERY_RECYCLING.url], data: one(KENNESAW_BATTERY_RECYCLING) },
  'local/georgia-kennesaw-light-bulb-recycling': { title: "Light Bulb Recycling in Kennesaw, GA", group: 'Location pages', urls: [KENNESAW_LIGHT_BULB_RECYCLING.url], data: one(KENNESAW_LIGHT_BULB_RECYCLING) },
  'local/georgia-kennesaw-ballast-recycling': { title: "Ballast Recycling in Kennesaw, GA", group: 'Location pages', urls: [KENNESAW_BALLAST_RECYCLING.url], data: one(KENNESAW_BALLAST_RECYCLING) },
  'local/south-carolina-williamston-electronic-recycling': { title: "Electronics Recycling in Williamston, SC", group: 'Location pages', urls: [WILLIAMSTON_ELECTRONIC_RECYCLING.url], data: one(WILLIAMSTON_ELECTRONIC_RECYCLING) },
  'local/south-carolina-williamston-battery-recycling': { title: "Battery Recycling in Williamston, SC", group: 'Location pages', urls: [WILLIAMSTON_BATTERY_RECYCLING.url], data: one(WILLIAMSTON_BATTERY_RECYCLING) },
  'local/south-carolina-williamston-light-bulb-recycling': { title: "Light Bulb Recycling in Williamston, SC", group: 'Location pages', urls: [WILLIAMSTON_LIGHT_BULB_RECYCLING.url], data: one(WILLIAMSTON_LIGHT_BULB_RECYCLING) },
  'local/south-carolina-williamston-ballast-recycling': { title: "Ballast Recycling in Williamston, SC", group: 'Location pages', urls: [WILLIAMSTON_BALLAST_RECYCLING.url], data: one(WILLIAMSTON_BALLAST_RECYCLING) },
  'local/texas-fort-worth-electronic-recycling': { title: "Electronics Recycling in Fort Worth, TX", group: 'Location pages', urls: [FORT_WORTH_ELECTRONIC_RECYCLING.url], data: one(FORT_WORTH_ELECTRONIC_RECYCLING) },
  'local/texas-fort-worth-battery-recycling': { title: "Battery Recycling in Fort Worth, TX", group: 'Location pages', urls: [FORT_WORTH_BATTERY_RECYCLING.url], data: one(FORT_WORTH_BATTERY_RECYCLING) },
  'local/texas-fort-worth-light-bulb-recycling': { title: "Light Bulb Recycling in Fort Worth, TX", group: 'Location pages', urls: [FORT_WORTH_LIGHT_BULB_RECYCLING.url], data: one(FORT_WORTH_LIGHT_BULB_RECYCLING) },
  'local/texas-fort-worth-ballast-recycling': { title: "Ballast Recycling in Fort Worth, Texas", group: 'Location pages', urls: [FORT_WORTH_BALLAST_RECYCLING.url], data: one(FORT_WORTH_BALLAST_RECYCLING) },
  'local/ballast-recycling-chicago': { title: "Ballast Recycling in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_BALLAST_RECYCLING.url], data: one(CHICAGO_BALLAST_RECYCLING) },
  'local/battery-recycling-chicago': { title: "Battery Recycling in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_BATTERY_RECYCLING.url], data: one(CHICAGO_BATTERY_RECYCLING) },
  'local/hard-drive-destruction-chicago': { title: "Hard Drive Destruction in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_HARD_DRIVE_DESTRUCTION.url], data: one(CHICAGO_HARD_DRIVE_DESTRUCTION) },
  'local/light-bulb-recycling-chicago': { title: "Light Bulb Recycling in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_LIGHT_BULB_RECYCLING.url], data: one(CHICAGO_LIGHT_BULB_RECYCLING) },
  'local/off-site-shredding-chicago': { title: "Off-Site Shredding in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_OFF_SITE_SHREDDING.url], data: one(CHICAGO_OFF_SITE_SHREDDING) },
  'local/paper-shredding-chicago': { title: "Paper Shredding Services in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_PAPER_SHREDDING.url], data: one(CHICAGO_PAPER_SHREDDING) },
  'local/phone-shredding-chicago': { title: "Phone Shredding Service in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_PHONE_SHREDDING.url], data: one(CHICAGO_PHONE_SHREDDING) },
  'local/tv-recycling-chicago': { title: "Television Recycling in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_TV_RECYCLING.url], data: one(CHICAGO_TV_RECYCLING) },
  'local/electronic-recycling-chicago': { title: "Electronics Recycling in Chicago, Illinois", group: 'Location pages', urls: [CHICAGO_ELECTRONIC_RECYCLING.url], data: one(CHICAGO_ELECTRONIC_RECYCLING) },
  'landing/battery-recycling-Wisconsin': { title: "Battery Recycling in Wisconsin (Google Ads)", group: 'State landing pages', urls: [LANDING_WISCONSIN_BATTERY_RECYCLING.url], data: one(LANDING_WISCONSIN_BATTERY_RECYCLING) },
  'landing/electronic-recycle-Wisconsin': { title: "Electronics Recycling in Wisconsin (Google Ads)", group: 'State landing pages', urls: [LANDING_WISCONSIN_ELECTRONIC_RECYCLE.url], data: one(LANDING_WISCONSIN_ELECTRONIC_RECYCLE) },
  'landing/light-bulbs-Wisconsin': { title: "Light Bulb Recycling in Wisconsin (Google Ads)", group: 'State landing pages', urls: [LANDING_WISCONSIN_LIGHT_BULBS.url], data: one(LANDING_WISCONSIN_LIGHT_BULBS) },
  'landing/battery-recycling-Minnesota': { title: "Battery Recycling in Minnesota (Google Ads)", group: 'State landing pages', urls: [LANDING_MINNESOTA_BATTERY_RECYCLING.url], data: one(LANDING_MINNESOTA_BATTERY_RECYCLING) },
  'landing/electronic-recycle-Minnesota': { title: "Electronics Recycling in Minnesota (Google Ads)", group: 'State landing pages', urls: [LANDING_MINNESOTA_ELECTRONIC_RECYCLE.url], data: one(LANDING_MINNESOTA_ELECTRONIC_RECYCLE) },
  'landing/light-bulbs-Minnesota': { title: "Light Bulb Recycling in Minnesota (Google Ads)", group: 'State landing pages', urls: [LANDING_MINNESOTA_LIGHT_BULBS.url], data: one(LANDING_MINNESOTA_LIGHT_BULBS) },
  'landing/battery-recycling-Chicago': { title: "Battery Recycling in Chicago, Illinois (Google Ads)", group: 'State landing pages', urls: [LANDING_CHICAGO_BATTERY_RECYCLING.url], data: one(LANDING_CHICAGO_BATTERY_RECYCLING) },
  'landing/electronic-recycle-Chicago': { title: "Electronics Recycling in Chicago, Illinois (Google Ads)", group: 'State landing pages', urls: [LANDING_CHICAGO_ELECTRONIC_RECYCLE.url], data: one(LANDING_CHICAGO_ELECTRONIC_RECYCLE) },
  'landing/light-bulbs-Chicago': { title: "Light Bulb Recycling in Chicago, Illinois (Google Ads)", group: 'State landing pages', urls: [LANDING_CHICAGO_LIGHT_BULBS.url], data: one(LANDING_CHICAGO_LIGHT_BULBS) },
  'landing/universal-waste-recycling-Minnesota': { title: "Universal Waste Recycling in Minnesota (Google Ads)", group: 'State landing pages', urls: [LANDING_MINNESOTA_UNIVERSAL_WASTE.url], data: one(LANDING_MINNESOTA_UNIVERSAL_WASTE) },
  'landing/universal-waste-recycling-Wisconsin': { title: "Universal Waste Recycling in Wisconsin (Google Ads)", group: 'State landing pages', urls: [LANDING_WISCONSIN_UNIVERSAL_WASTE.url], data: one(LANDING_WISCONSIN_UNIVERSAL_WASTE) },
  'landing/universal-waste-recycling-Chicago': { title: "Universal Waste Recycling in Chicago (Google Ads)", group: 'State landing pages', urls: [LANDING_CHICAGO_UNIVERSAL_WASTE.url], data: one(LANDING_CHICAGO_UNIVERSAL_WASTE) },
  'area/new-berlin-recycling-center': { title: "New Berlin Recycling Center", group: 'Location pages', urls: [NEW_BERLIN_RECYCLING_CENTER.url], data: one(NEW_BERLIN_RECYCLING_CENTER) },
  'area/sheboygan': { title: "Sheboygan Recycling", group: 'Location pages', urls: [SHEBOYGAN.url], data: one(SHEBOYGAN) },
  'area/tv-recycling-green-bay': { title: "TV Recycling in Green Bay", group: 'Location pages', urls: [TV_RECYCLING_GREEN_BAY.url], data: one(TV_RECYCLING_GREEN_BAY) },
  'area/fond-du-lac-recycling': { title: "Fond du Lac Recycling Service", group: 'Location pages', urls: [FOND_DU_LAC_RECYCLING.url], data: one(FOND_DU_LAC_RECYCLING) },
  'area/appleton-recycling': { title: "Appleton Recycling (Calumet County)", group: 'Location pages', urls: [APPLETON_RECYCLING.url], data: one(APPLETON_RECYCLING) },
  'area/roseville': { title: "Roseville Recycling Center", group: 'Location pages', urls: [ROSEVILLE.url], data: one(ROSEVILLE) },
  'area/electronic-recycling-in-woodbury': { title: "Electronic Recycling in Woodbury", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_IN_WOODBURY.url], data: one(ELECTRONIC_RECYCLING_IN_WOODBURY) },
  'area/brooklyn-park-recycling-center': { title: "Brooklyn Park Recycling Center", group: 'Location pages', urls: [BROOKLYN_PARK_RECYCLING_CENTER.url], data: one(BROOKLYN_PARK_RECYCLING_CENTER) },
  'area/shredding-wisconsin': { title: "Paper Shredding Wisconsin", group: 'Location pages', urls: [SHREDDING_WISCONSIN.url], data: one(SHREDDING_WISCONSIN) },
  'area/lewisburg-tennessee': { title: "Lewisburg, Tennessee", group: 'Location pages', urls: [LEWISBURG_TENNESSEE.url], data: one(LEWISBURG_TENNESSEE) },
  'area/recycling-kits-in-ohio': { title: "Recycling Kits in Ohio", group: 'Location pages', urls: [RECYCLING_KITS_OHIO.url], data: one(RECYCLING_KITS_OHIO) },
  'area/recycling-kits-in-florida': { title: "Recycling Kits in Florida", group: 'Location pages', urls: [RECYCLING_KITS_FLORIDA.url], data: one(RECYCLING_KITS_FLORIDA) },
  'area/ontario-california': { title: "Ontario, California", group: 'Location pages', urls: [ONTARIO_CALIFORNIA.url], data: one(ONTARIO_CALIFORNIA) },
  'area/shredding-racine': { title: "Racine Paper Shredding Services", group: 'Location pages', urls: [SHREDDING_RACINE.url], data: one(SHREDDING_RACINE) },
  'area/shredding-appleton': { title: "Appleton Shredding Services", group: 'Location pages', urls: [SHREDDING_APPLETON.url], data: one(SHREDDING_APPLETON) },
  'area/roseville-electronic-recycling': { title: "Roseville Electronic Recycling", group: 'Location pages', urls: [ROSEVILLE_ELECTRONIC_RECYCLING.url], data: one(ROSEVILLE_ELECTRONIC_RECYCLING) },
  'area/computer-recycle-minneapolis': { title: "Computer Recycling in Minneapolis Minnesota", group: 'Location pages', urls: [COMPUTER_RECYCLE_MINNEAPOLIS.url], data: one(COMPUTER_RECYCLE_MINNEAPOLIS) },
  'area/madison-electronic-recycling': { title: "Electronic Recycling Madison, WI", group: 'Location pages', urls: [MADISON_ELECTRONIC_RECYCLING.url], data: one(MADISON_ELECTRONIC_RECYCLING) },
  'area/electronic-recycling-madison': { title: "Electronic Recycling, Madison, Wi", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_MADISON.url], data: one(ELECTRONIC_RECYCLING_MADISON) },
  'area/electronic-recycling-appleton': { title: "Sustainable Electronic Recycling in Appleton Wisconsin", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_APPLETON.url], data: one(ELECTRONIC_RECYCLING_APPLETON) },
  'area/electronics-recycling-green-bay': { title: "Electronics Recycling in Green Bay", group: 'Location pages', urls: [ELECTRONICS_RECYCLING_GREEN_BAY.url], data: one(ELECTRONICS_RECYCLING_GREEN_BAY) },
  'area/electronic-recycling-green-bay': { title: "Green Bay electronic recycling center", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_GREEN_BAY.url], data: one(ELECTRONIC_RECYCLING_GREEN_BAY) },
  'area/tv-recycling-madison': { title: "Innovative TV Recycling in Madison", group: 'Location pages', urls: [TV_RECYCLING_MADISON.url], data: one(TV_RECYCLING_MADISON) },
  'area/richfield-recycling-services': { title: "Richfield Recycling Services", group: 'Location pages', urls: [RICHFIELD_RECYCLING_SERVICES.url], data: one(RICHFIELD_RECYCLING_SERVICES) },
  'area/minneapolis-recycling-center': { title: "Minneapolis Recycling Center", group: 'Location pages', urls: [MINNEAPOLIS_RECYCLING_CENTER.url], data: one(MINNEAPOLIS_RECYCLING_CENTER) },
  'area/shredding-milwaukee': { title: "Milwaukee Shredding Service", group: 'Location pages', urls: [SHREDDING_MILWAUKEE.url], data: one(SHREDDING_MILWAUKEE) },
  'area/shredding-madison': { title: "Madison Shredding Service", group: 'Location pages', urls: [SHREDDING_MADISON.url], data: one(SHREDDING_MADISON) },
  'area/shredding-des-moines': { title: "Des Moines Shredding Service", group: 'Location pages', urls: [SHREDDING_DES_MOINES.url], data: one(SHREDDING_DES_MOINES) },
  'area/tv-recycling-des-moines': { title: "TV Recycling in Des Moines", group: 'Location pages', urls: [TV_RECYCLING_DES_MOINES.url], data: one(TV_RECYCLING_DES_MOINES) },
  'area/computer-recycle-des-moines': { title: "Environmental-Friendly Computer Recycling in Des Moines Minnesota", group: 'Location pages', urls: [COMPUTER_RECYCLE_DES_MOINES.url], data: one(COMPUTER_RECYCLE_DES_MOINES) },
  'area/electronic-recycling-des-moines': { title: "Sustainable Electronic Recycling in Des Moines", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_DES_MOINES.url], data: one(ELECTRONIC_RECYCLING_DES_MOINES) },
  'area/computer-recycle-milwaukee': { title: "Computer Recycling in Milwaukee Wisconsin", group: 'Location pages', urls: [COMPUTER_RECYCLE_MILWAUKEE.url], data: one(COMPUTER_RECYCLE_MILWAUKEE) },
  'area/tv-recycling-milwaukee': { title: "TV Recycling in Milwaukee WI", group: 'Location pages', urls: [TV_RECYCLING_MILWAUKEE.url], data: one(TV_RECYCLING_MILWAUKEE) },
  'area/oconomowoc-recycling-center': { title: "Oconomowoc Recycling Center", group: 'Location pages', urls: [OCONOMOWOC_RECYCLING_CENTER.url], data: one(OCONOMOWOC_RECYCLING_CENTER) },
  'area/waukesha-electronic-recycling': { title: "Sustainable Electronic Recycling in Waukesha WI", group: 'Location pages', urls: [WAUKESHA_ELECTRONIC_RECYCLING.url], data: one(WAUKESHA_ELECTRONIC_RECYCLING) },
  'area/battery-recycling-waukesha': { title: "Battery Recycling Waukesha", group: 'Location pages', urls: [BATTERY_RECYCLING_WAUKESHA.url], data: one(BATTERY_RECYCLING_WAUKESHA) },
  'area/tv-recycling-waukesha': { title: "TV Recycling in Waukesha", group: 'Location pages', urls: [TV_RECYCLING_WAUKESHA.url], data: one(TV_RECYCLING_WAUKESHA) },
  'area/appleton-electronic-recycling-center': { title: "Appleton Electronic Recycling", group: 'Location pages', urls: [APPLETON_ELECTRONIC_RECYCLING_CENTER.url], data: one(APPLETON_ELECTRONIC_RECYCLING_CENTER) },
  'area/madison': { title: "Madison Recycling Center", group: 'Location pages', urls: [MADISON.url], data: one(MADISON) },
  'area/battery-recycling-appleton': { title: "Battery Recycling Appleton", group: 'Location pages', urls: [BATTERY_RECYCLING_APPLETON.url], data: one(BATTERY_RECYCLING_APPLETON) },
  'area/battery-recycling-madison': { title: "Battery Recycling Madison", group: 'Location pages', urls: [BATTERY_RECYCLING_MADISON.url], data: one(BATTERY_RECYCLING_MADISON) },
  'area/fluorescent-bulb-recycle-madison': { title: "Bulb Recycling in Madison WI", group: 'Location pages', urls: [FLUORESCENT_BULB_RECYCLE_MADISON.url], data: one(FLUORESCENT_BULB_RECYCLE_MADISON) },
  'area/battery-recycling-in-minneapolis': { title: "Battery Recycling Minneapolis", group: 'Location pages', urls: [BATTERY_RECYCLING_IN_MINNEAPOLIS.url], data: one(BATTERY_RECYCLING_IN_MINNEAPOLIS) },
  'area/maple-grove-recycling-center': { title: "Maple Grove Recycling Center", group: 'Location pages', urls: [MAPLE_GROVE_RECYCLING_CENTER.url], data: one(MAPLE_GROVE_RECYCLING_CENTER) },
  'area/bulb-recycle-minneapolis': { title: "Bulb Recycling In Minneapolis, Minnesota", group: 'Location pages', urls: [BULB_RECYCLE_MINNEAPOLIS.url], data: one(BULB_RECYCLE_MINNEAPOLIS) },
  'area/bloomington-recycling-center': { title: "Bloomington Recycling Center", group: 'Location pages', urls: [BLOOMINGTON_RECYCLING_CENTER.url], data: one(BLOOMINGTON_RECYCLING_CENTER) },
  'area/st-cloud-recycling-center': { title: "St Cloud Recycling Center", group: 'Location pages', urls: [ST_CLOUD_RECYCLING_CENTER.url], data: one(ST_CLOUD_RECYCLING_CENTER) },
  'area/plymouth-recycling-center': { title: "Plymouth Recycling Center", group: 'Location pages', urls: [PLYMOUTH_RECYCLING_CENTER.url], data: one(PLYMOUTH_RECYCLING_CENTER) },
  'area/minnetonka-recycling-center': { title: "Minnetonka Recycling Center", group: 'Location pages', urls: [MINNETONKA_RECYCLING_CENTER.url], data: one(MINNETONKA_RECYCLING_CENTER) },
  'area/coon-rapids': { title: "Coon Rapids Recycling", group: 'Location pages', urls: [COON_RAPIDS.url], data: one(COON_RAPIDS) },
  'area/burnsville-recycling-center': { title: "Burnsville Recycling Center", group: 'Location pages', urls: [BURNSVILLE_RECYCLING_CENTER.url], data: one(BURNSVILLE_RECYCLING_CENTER) },
  'area/electronic-recycling-duluth': { title: "Sustainable Electronic Recycling in Duluth, MN", group: 'Location pages', urls: [ELECTRONIC_RECYCLING_DULUTH.url], data: one(ELECTRONIC_RECYCLING_DULUTH) },
  'area/shredding-minnesota': { title: "Document Shredding Minnesota", group: 'Location pages', urls: [SHREDDING_MINNESOTA.url], data: one(SHREDDING_MINNESOTA) },
  'area/shredding-st-paul': { title: "St. Paul Shredding Service", group: 'Location pages', urls: [SHREDDING_ST_PAUL.url], data: one(SHREDDING_ST_PAUL) },
  'area/shredding-green-bay': { title: "Shredding Services in Green Bay", group: 'Location pages', urls: [SHREDDING_GREEN_BAY.url], data: one(SHREDDING_GREEN_BAY) },
  'area/greenwood-indiana': { title: "Greenwood, Indiana", group: 'Location pages', urls: [GREENWOOD_INDIANA.url], data: one(GREENWOOD_INDIANA) },
  'area/bulb-recycle-milwaukee': { title: "Bulb Recycling In Milwaukee", group: 'Location pages', urls: [BULB_RECYCLE_MILWAUKEE.url], data: one(BULB_RECYCLE_MILWAUKEE) },
  'area/ocala-florida': { title: "Ocala, Florida", group: 'Location pages', urls: [OCALA_FLORIDA.url], data: one(OCALA_FLORIDA) },
  'area/kennesaw-georgia': { title: "Kennesaw, Georgia", group: 'Location pages', urls: [KENNESAW_GEORGIA.url], data: one(KENNESAW_GEORGIA) },
  'area/williamston-south-carolina': { title: "Williamston, South Carolina", group: 'Location pages', urls: [WILLIAMSTON_SOUTH_CAROLINA.url], data: one(WILLIAMSTON_SOUTH_CAROLINA) },
  'area/johnson-city-buffalo-tennessee': { title: "Johnson City (Buffalo), Tennessee", group: 'Location pages', urls: [JOHNSON_CITY_BUFFALO_TENNESSEE.url], data: one(JOHNSON_CITY_BUFFALO_TENNESSEE) },
  'area/tv-recycling-appleton': { title: "TV Recycling in Appleton WI", group: 'Location pages', urls: [TV_RECYCLING_APPLETON.url], data: one(TV_RECYCLING_APPLETON) },
  'area/edina-recycling-services': { title: "Edina Recycling Services", group: 'Location pages', urls: [EDINA_RECYCLING_SERVICES.url], data: one(EDINA_RECYCLING_SERVICES) },
  'area/shredding-duluth': { title: "Duluth Shredding Service", group: 'Location pages', urls: [SHREDDING_DULUTH.url], data: one(SHREDDING_DULUTH) },
  'area/phoenix-arizona': { title: "Phoenix, Arizona", group: 'Location pages', urls: [PHOENIX_ARIZONA.url], data: one(PHOENIX_ARIZONA) },
  'area/lakeville-recycling-center': { title: "Lakeville Recycling Center", group: 'Location pages', urls: [LAKEVILLE_RECYCLING_CENTER.url], data: one(LAKEVILLE_RECYCLING_CENTER) },
  'area/battery-recycling-st-paul': { title: "Battery Recycling St. Paul", group: 'Location pages', urls: [BATTERY_RECYCLING_ST_PAUL.url], data: one(BATTERY_RECYCLING_ST_PAUL) },
  'area/green-bay-recycling': { title: "Green Bay Recycling Center", group: 'Location pages', urls: [GREEN_BAY_RECYCLING.url], data: one(GREEN_BAY_RECYCLING) },
  'area/fort-worth-texas': { title: "Fort Worth, Texas", group: 'Location pages', urls: [FORT_WORTH_TEXAS.url], data: one(FORT_WORTH_TEXAS) },
  'area/east-bethel': { title: "East Bethel Recycling", group: 'Location pages', urls: [EAST_BETHEL.url], data: one(EAST_BETHEL) },
  'area/computer-recycling-madison': { title: "Environmental-Friendly Computer Recycling in Madison Wisconsin", group: 'Location pages', urls: [COMPUTER_RECYCLING_MADISON.url], data: one(COMPUTER_RECYCLING_MADISON) },
  'area/minneapolis': { title: "Recycling Solutions for All! in Minneapolis", group: 'Location pages', urls: [MINNEAPOLIS.url], data: one(MINNEAPOLIS) },
  'area/battery-recycling-green-bay': { title: "Battery Recycling Green Bay", group: 'Location pages', urls: [BATTERY_RECYCLING_GREEN_BAY.url], data: one(BATTERY_RECYCLING_GREEN_BAY) },
  'area/shredding-waukesha': { title: "Waukesha Shredding Service", group: 'Location pages', urls: [SHREDDING_WAUKESHA.url], data: one(SHREDDING_WAUKESHA) },

  /* ----------------------------------------------- legal and other pages -- */
  /* The MDX pages (27 Sep 2026): one box per paragraph, heading or list, in
     Markdown. See src/content/mdx-docs.ts. */
  'legal/privacy-policy': { title: 'Privacy Policy', group: 'Legal and other pages', urls: ['/privacy-policy/'], data: mdxDoc('pages/privacy-policy.mdx'), note: MD_NOTE },
  'legal/terms-of-services': { title: 'Terms of Services', group: 'Legal and other pages', urls: ['/terms-of-services/'], data: mdxDoc('pages/terms-of-services.mdx'), note: MD_NOTE },
  'legal/cookies-and-personal-information': { title: 'Cookies and Personal Information', group: 'Legal and other pages', urls: ['/cookies-and-personal-information/'], data: mdxDoc('pages/cookies-and-personal-information.mdx'), note: MD_NOTE },
  'page/thank-you': { title: 'Thank You page', group: 'Legal and other pages', urls: ['/thank-you/'], data: mdxDoc('pages/thank-you.mdx'), note: `Where a form lands after it is sent. ${MD_NOTE}` },
  'not-found': { title: 'Page not found (404)', group: 'Legal and other pages', urls: ['/this-page-does-not-exist/'], data: mod(notFound),
    note: 'What anyone sees at an address that does not exist.' },

  /* ------------------------------------------------------- shared blocks -- */
  facilities: { title: 'Facilities (Minnesota and Wisconsin)', group: 'Shared blocks', urls: ['/minnesota-recycling/', '/wisconsin-recycling/', '/all-locations/', '/contact-us/'], data: mod(facilities, ['FACILITIES']),
    note: 'The two facility pages, plus facility details wherever else they show.',
    pages: [
      { title: 'Minnesota Facility (Blaine)', url: '/minnesota-recycling/', group: 'Location pages', note: 'Opens "Facilities (Minnesota and Wisconsin)", previewing this page. The Minnesota card and page copy are under Minnesota.' },
      { title: 'Wisconsin Facility (New Berlin)', url: '/wisconsin-recycling/', group: 'Location pages', note: 'Opens "Facilities (Minnesota and Wisconsin)", previewing this page. The Wisconsin card and page copy are under Wisconsin.' },
    ] },
  certifications: { title: 'Certifications (shared)', group: 'Shared blocks', urls: ['/', '/light-bulbs/', '/services/', '/industries/'], data: mod(certifications, ['R2_DIRECTORY']),
    note: 'Certification logos and copy used on the homepage, the services and industries pages, every service, industry and state page, and the footer.' },
  'site-header': { title: 'Navbar and header (every page)', group: 'Shared blocks', urls: ['/'], data: mod(nav, ['MAIL_IN']),
    note: 'The navbar: menu labels and links, the top bar, the buttons, and the About, Industries and Blogs menu text. The Services menu items come from "Services page".' },
  'site-footer': { title: 'Footer (every page)', group: 'Shared blocks', urls: ['/'], data: mod(siteFooter) },
  'county-shared': { title: 'Location pages: shared blocks', group: 'Shared blocks', urls: [ANOKA.url, BLAINE.url, '/fort-worth-texas/'], data: mod(countyShared),
    note: 'On every county and area location page: the three service cards (pickup, drop-off, mail-in), the Free Estimate banner, the Items We Accept lists, and the card and line icons.' },
  'locations-directory': { title: 'Location directory (footer and facility pages)', group: 'Shared blocks', urls: ['/minnesota-recycling/', '/wisconsin-recycling/', '/'], data: one({ DIRECTORY_COPY }),
    note: 'The Recycling Locations columns at the foot of every page, and the Counties We Serve cards on the Minnesota and Wisconsin pages. Rename, reorder or remove links here; new location pages are added by the developers.' },
  /* Sections a writer adds to one page: text, pictures, picture + text, a
     button (16 Dec 2026). Always edited for one page at a time (the row
     `page-sections@<url>`); rendered by <Main> (src/components/ui/Main.tsx). */
  'page-sections': { title: 'Added sections (any page)', group: 'Shared blocks', urls: ['/'],
    data: (): { SECTIONS: AddedSection[] } => ({ SECTIONS: [] }),
    note: 'New sections for one page: headings and paragraphs, pictures, picture + text, a button. Choose the page, then click "Add a section here" in the preview where it should go.' },
  emails: { title: 'Residential auto-reply email', group: 'Shared blocks', urls: [], data: mod(emails),
    note: 'Sent to residential enquiries. No page preview: send a test enquiry after publishing.' },
} satisfies Record<string, Doc>

/** The MDX pages that have a document, by URL (the catch-all route reads it). */
export const MDX_DOC_BY_URL: Record<string, DocKey> = {
  '/privacy-policy/': 'legal/privacy-policy',
  '/terms-of-services/': 'legal/terms-of-services',
  '/cookies-and-personal-information/': 'legal/cookies-and-personal-information',
  '/thank-you/': 'page/thank-you',
}

export type DocKey = keyof typeof DOCS
export type DocData<K extends DocKey> = ReturnType<(typeof DOCS)[K]['data']>

export const DOC_KEYS = Object.keys(DOCS) as DocKey[]
export const isDocKey = (k: unknown): k is DocKey => typeof k === 'string' && Object.hasOwn(DOCS, k)

/* ------------------------------------------------------- page titles -- */

/**
 * A page's <title> and meta description as Admin -> Pages edits them (1 Oct
 * 2026, Asim: "add the title description of page in pages so content writer
 * can edit that from pages"). Empty means the page keeps its own (url-map,
 * the SEO sheet in src/data/page-seo.ts, or its data file); src/lib/
 * page-meta.ts lays a filled one over that.
 */
export type PageMeta = { url: string; title: string; description: string }

/**
 * Which document carries each page's title and description: the document
 * whose first URL it is (the page it is about), else the first document
 * listing it at all. Shared blocks never do: their URLs are only where they
 * can be previewed.
 */
export const SEO_OWNER: Record<string, DocKey> = (() => {
  const out: Record<string, DocKey> = {}
  // A page given its own row (`pages`) belongs to that document first, even a shared one.
  for (const k of DOC_KEYS) for (const p of (DOCS[k] as Doc).pages ?? []) if (!out[p.url]) out[p.url] = k
  const own = DOC_KEYS.filter((k) => (DOCS[k] as Doc).group !== 'Shared blocks' && k !== 'not-found')
  for (const k of own) { const u = DOCS[k].urls[0]; if (u && !out[u]) out[u] = k }
  for (const k of own) for (const u of DOCS[k].urls) if (!out[u]) out[u] = k
  return out
})()

/** The pages a document carries the title and description of. */
export const metaUrls = (key: DocKey) => (DOCS[key].urls as readonly string[]).filter((u) => SEO_OWNER[u] === key)

/** A document's data as content() and the editor see it: the module's, plus META. */
export function docData(key: DocKey): unknown {
  const data = DOCS[key].data() as Record<string, unknown>
  const urls = metaUrls(key)
  if (!urls.length || Array.isArray(data)) return data
  return { META: urls.map((url): PageMeta => ({ url, title: '', description: '' })), ...data }
}

/** Plain JSON copy of a document's defaults (what the editor starts from). */
export function defaultsOf(key: DocKey): unknown {
  return JSON.parse(JSON.stringify(docData(key)))
}
