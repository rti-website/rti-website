import Image from 'next/image'
import Link from 'next/link'
import { href } from '@/lib/urls'
import { Section } from '@/components/design/Frame'
import { Eyebrow } from '@/components/ui/Bits'
import type { Facility } from '@/data/facilities'
import { content } from '@/lib/page-content'
import { FACILITY_DOC_PAGES, LOCAL_FACILITY_PAGES, LOCAL_SERVICE_LABEL } from '@/data/local-pages'
import { inline, plain } from '@/components/ui/Inline'

/**
 * "What This Location Accepts" — Figma 6744:8796 (Minnesota, six tiles) /
 * 6746:8547 (Wisconsin, four). White, py90, gap 44: a 780px heading block
 * (eyebrow, 36px title, 16px lead) over a row of 196px tiles 20 apart, each
 * #eaf4f5 r12 px20 py24 with a 44px teal r12 icon box and a 14.5px label.
 *
 * The row is centred, so four tiles sit narrower than six without a second
 * layout — the frame itself starts the Wisconsin row at x538 rather than 322
 * for exactly that reason.
 *
 * Icons are the frame's own exports, one per material, white on the teal box
 * — see data/figma-assets.json. They are NOT the teal line-art the service
 * cards use (svc-*.png): those are teal on transparent and cannot be
 * recoloured to white without re-exporting, and the designer drew a different
 * set here.
 *
 * MOBILE — 6751:2591. A two-column grid of 169x107 tiles, 12 apart, icon box
 * 40 with an 18px glyph, label 14; the lead is not drawn.
 *
 * LINKS (24 Sep 2026): a tile whose service has a published location page
 * (/minnesota-recycling/battery-recycling/ and so on, Admin -> Locations)
 * links to it, so the facility page is the hub the SEO brief asks for. Tiles
 * without one stay plain, as before.
 */
export async function LocationMaterials({ top, height, f, links = {} }: {
  top: number; height: number; f: Facility
  /** Material id (its fixed name) -> published service page. */
  links?: Record<string, string>
}) {
  const { DETAIL_COPY } = await content('facilities')
  const site = f.slug.replace(/-recycling$/, '') as keyof typeof LOCAL_FACILITY_PAGES
  // Minnesota's links open the Blaine pages (/minnesota/blaine/<service>/, 3 Nov 2026),
  // Wisconsin's the New Berlin pages (/wisconsin/new-berlin/<service>/, 5 Nov 2026).
  const services = Object.entries(FACILITY_DOC_PAGES[site] ?? LOCAL_FACILITY_PAGES[site] ?? {})
    .sort(([a], [b]) => Object.keys(LOCAL_SERVICE_LABEL).indexOf(a) - Object.keys(LOCAL_SERVICE_LABEL).indexOf(b))
    .map(([svc, p]) => ({ label: LOCAL_SERVICE_LABEL[svc] ?? svc, href: p.url }))
  return (
    <Section top={top} height={height} label="6744:8796" className="flex flex-col items-center gap-[24px] bg-white px-[20px] py-[44px] lg:gap-[44px] lg:px-0 lg:py-[90px]">
      <div className="flex w-full flex-col items-center gap-[10px] text-center lg:w-[780px]">
        <Eyebrow>{inline(DETAIL_COPY.materials.eyebrow)}</Eyebrow>
        <h2 className="font-sans text-[24px] font-semibold leading-[30px] text-black lg:text-[36px] lg:leading-normal">{inline(DETAIL_COPY.materials.heading)}</h2>
        <p className="font-roboto text-[16px] leading-normal text-muted max-lg:hidden">{inline(f.materialsLead)}</p>
      </div>

      <ul className="grid w-full grid-cols-2 gap-[12px] lg:flex lg:w-auto lg:gap-[20px]">
        {f.materials.map((m) => {
          /* Looked up by the material's fixed id, not its (editable) label. */
          const link = links[m.id ?? m.label]
          const tile = 'flex flex-col gap-[10px] rounded-[12px] bg-[#eaf4f5] px-[16px] py-[20px] lg:w-[196px] lg:gap-[12px] lg:px-[20px] lg:py-[24px]'
          const inner = (
            <>
              <span className="grid size-[40px] place-items-center rounded-[12px] bg-brand lg:size-[44px]">
                <Image src={m.icon} alt="" width={20} height={20} unoptimized className="size-[18px] lg:size-[20px]" />
              </span>
              <span className="font-sans text-[14px] font-medium leading-[1.3] text-heading lg:text-[14.5px]">
                {inline(m.label)}{link && <span aria-hidden="true" className="text-brand"> &rarr;</span>}
              </span>
            </>
          )
          return (
            <li key={m.id ?? m.label} className="flex">
              {link
                ? <Link href={href(link)} className={`${tile} w-full transition-colors hover:bg-[#dcefef]`}>{inner}</Link>
                : <span className={`${tile} w-full`}>{inner}</span>}
            </li>
          )
        })}
      </ul>

      {/* 9 Oct 2026 (SEO sheet, Orphan Pages): a link to every service page
          of this facility, so none of them is an orphan. */}
      {services.length > 0 && (
        <nav aria-label={plain(DETAIL_COPY.materials.services)} className="flex w-full flex-col items-center gap-[12px] lg:w-[1100px]">
          <p className="font-sans text-[15px] font-semibold text-heading lg:text-[16px]">{inline(DETAIL_COPY.materials.services)}</p>
          <ul className="flex flex-wrap justify-center gap-[8px] lg:gap-[10px]">
            {services.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className="inline-flex h-[34px] items-center rounded-full border border-[#cfe5e7] bg-white px-[14px] font-sans text-[13px] font-medium text-heading transition-colors hover:border-brand hover:text-brand lg:h-[36px] lg:px-[16px] lg:text-[13.5px]">{plain(s.label)}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </Section>
  )
}
