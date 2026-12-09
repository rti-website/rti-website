import { pageMetadata } from '@/lib/page-meta'
import { content } from '@/lib/page-content'
import { LocalServicePage } from '@/components/sections/locations/LocalServicePage'
import { localDocKey, type LocalPage } from '@/data/local-pages'
import { CHICAGO_PAPER_SHREDDING as PAGE } from '@/data/local-pages/chicago-paper-shredding'
import { setPagePath } from '@/lib/page-scope'

/**
 * "Paper Shredding Services in Chicago, Illinois" (Asim, 30 Sep 2026). Reached by URL and the sitemap only;
 * nothing in the menus links here. Copy in
 * src/data/local-pages/chicago-paper-shredding.ts, build in LocalServicePage.
 */
export const generateMetadata = () => pageMetadata({ url: PAGE.url, title: PAGE.seo.title, description: PAGE.seo.description })

export default async function Page() {
  setPagePath('/paper-shredding-chicago/')
  return <LocalServicePage page={(await content(localDocKey(PAGE))) as LocalPage} />
}
