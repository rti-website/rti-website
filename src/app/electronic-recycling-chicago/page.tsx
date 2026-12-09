import { pageMetadata } from '@/lib/page-meta'
import { content } from '@/lib/page-content'
import { LocalServicePage } from '@/components/sections/locations/LocalServicePage'
import { localDocKey, type LocalPage } from '@/data/local-pages'
import { CHICAGO_ELECTRONIC_RECYCLING as PAGE } from '@/data/local-pages/chicago-electronic-recycling'
import { setPagePath } from '@/lib/page-scope'

/**
 * "Electronics Recycling in Chicago, Illinois" (Asim, 30 Sep 2026). Reached by URL and the sitemap only;
 * nothing in the menus links here. At the old WordPress Chicago URL; the page's SEO title and description stay as they were (data/url-map.csv). Copy in
 * src/data/local-pages/chicago-electronic-recycling.ts, build in LocalServicePage.
 */
export const generateMetadata = () => pageMetadata({ url: PAGE.url, title: PAGE.seo.title, description: PAGE.seo.description })

export default async function Page() {
  setPagePath('/electronic-recycling-chicago/')
  return <LocalServicePage page={(await content(localDocKey(PAGE))) as LocalPage} />
}
