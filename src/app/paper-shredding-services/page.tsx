import { ServiceDetailPage } from '@/components/sections/service/ServiceDetailPage'
import { pageMetadata } from '@/lib/page-meta'
import { content } from '@/lib/page-content'
import { CONTENT } from '@/data/paper-shredding'
import { setPagePath } from '@/lib/page-scope'

/**
 * Paper Shredding — Figma 6142:2048 "Service Details".
 *
 * All the copy lives in src/data/paper-shredding.ts; the layout is the shared
 * ServiceDetailPage. `layout` carries the only two per-page numbers: the
 * heights of the two prose blocks, measured in a browser against this page's
 * real copy (Figma sizes them 495 and 579 around placeholder text).
 * Re-measure with `node scripts/measure-service-pages.mjs` after a copy change.
 */
export const generateMetadata = () => pageMetadata({
  url: CONTENT.url,
  title: CONTENT.liveSeo.title,
  description: CONTENT.liveSeo.description,
})

export default async function Page() {
  setPagePath('/paper-shredding-services/')
  // The copy with the admin's edits (Admin -> Pages); metadata above stays on the static import.
  const { CONTENT: copy } = await content('paper-shredding')
  return <ServiceDetailPage content={copy} layout={{ intro: 818, process: 1016, accept: 532 }} />
}
