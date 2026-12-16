import Link from 'next/link'
import { Header } from '@/components/sections/Header'
import { Footer } from '@/components/sections/Footer'
import { FlowCanvas } from '@/components/design/Frame'
import { InteriorHeroArt } from '@/components/ui/InteriorHeroArt'
import { FOOTER_H } from '@/lib/layout'
import { href } from '@/lib/urls'
import { content } from '@/lib/page-content'
import { inline, plain } from '@/components/ui/Inline'
import { Main } from '@/components/ui/Main'

/**
 * The 404 page.
 *
 * Returns a real HTTP 404. A 200 page that says "not found" is a soft 404 and
 * Google treats it as a quality problem — that part was already right.
 *
 * !! IT USED TO BE AN UNSTYLED <h1> AND TWO <a> TAGS. On a site with ~600
 * migrating URLs this is the page a crawler and a person both land on whenever
 * a redirect is missed, and it had no header, no footer, no styling and no way
 * back into the site except two raw links. Rebuilt in the end-to-end QA,
 * 17 Sep 2026, with the same chrome as every other page.
 *
 * The two <a href> tags were also flagged by the new lint run
 * (next/no-html-link-for-pages): a bare <a> to an internal route throws away
 * the prefetched client navigation and reloads the whole document.
 *
 * FlowCanvas rather than Canvas: there is no Figma frame for this page and no
 * designer-decided height, so it sits in normal flow like /faqs/ and the post
 * template. The Footer still needs its own relative box of exactly FOOTER_H.
 */


export default async function NotFound() {
  // Editable in Admin -> Pages (27 Sep 2026); src/data/not-found.ts is the original.
  const { NOT_FOUND: t, NOT_FOUND_LINKS: links } = await content('not-found')
  return (
    <FlowCanvas>
      <Header />
      <Main>
        <div className="relative overflow-hidden bg-navy py-[48px] lg:h-[380px] lg:py-0">
          <InteriorHeroArt />
          <div className="relative flex h-full flex-col justify-center px-[20px] lg:px-[319px]">
            <span className="font-roboto text-[11.011px] font-bold uppercase leading-[16.517px] tracking-[0.8909px] text-white/50">
              {inline(t.eyebrow)}
            </span>
            <h1 className="mt-[18px] font-sans text-[32px] font-semibold leading-[40px] text-white lg:text-[60px] lg:leading-[74.7px]">
              {inline(t.heading)}
            </h1>
            <p className="mt-[14px] w-full font-roboto text-[16px] leading-[24px] text-white/70 lg:w-[620px] lg:text-[20px] lg:leading-[30.031px]">
              {inline(t.text)}
            </p>
          </div>
        </div>

        <section className="bg-white px-[20px] py-[48px] lg:px-0 lg:py-[90px]">
          <div className="mx-auto grid w-full grid-cols-1 gap-[16px] lg:w-[1280px] lg:grid-cols-3 lg:gap-[24px]">
            {links.map((l) => (
              <Link
                key={l.to}
                href={href(l.to)}
                className="post-card flex flex-col rounded-[12px] border border-[#e5e5e5] bg-white p-[24px] hover:shadow-[0_10px_28px_rgba(13,39,80,0.18)] lg:p-[29px]"
              >
                <span className="post-card__title font-sans text-[20px] font-medium leading-[1.3] text-[#132119] transition-colors">
                  {plain(l.label)}
                </span>
                <span className="post-card__date mt-[10px] font-roboto text-[15px] leading-[1.5] text-muted transition-colors">
                  {plain(l.blurb)}
                </span>
                <span className="post-card__read mt-auto pt-[18px] font-roboto text-[13px] font-medium text-brand transition-colors">
                  {plain(t.go)} &rarr;
                </span>
              </Link>
            ))}
          </div>
        </section>
      </Main>

      {/* lg-only: the footer is FOOTER_H design px on the board and about
          twice that on a phone, so a fixed box would end long before the
          footer does. */}
      <div className="relative lg:h-[var(--footer-h)]" style={{ '--footer-h': `${FOOTER_H}px` } as React.CSSProperties}>
        <Footer top={0} />
      </div>
    </FlowCanvas>
  )
}
