import Image from 'next/image'
import { Section } from '@/components/design/Frame'
import type { ImageCrop } from '@/data/service-page'
import { inline, plain } from '@/components/ui/Inline'

/**
 * The two-column prose blocks on a service detail page, both on #f8faf9:
 *
 *   media="right"  Figma 6197:4463 — px320 py100, gap 80, photo 568 wide,
 *                  rounded 20, text column 632.
 *   media="left"   Figma 6173:4386 — gap 110, pr310, photo on the left.
 *
 * The design bleeds that left photo off the canvas edge. It reads as a mistake
 * next to a page where everything else starts at x319, so the photo is inset
 * instead: an 80px left gutter, 60px top and bottom, and the same rounded-[20px]
 * as the first block's photo, which makes it a placed image rather than a
 * cropped one. The vertical padding moved from the text column to the section
 * so both sides share it.
 *
 * The heading box is 566 wide and 63 tall in both.
 *
 * MOBILE — Figma 6638:10510 (media right) and 6655:2297 (media left) in file
 * BVtf2AOuUOcYbiMIlcKmbC. Both are the SAME shape, and both put the PHOTO
 * FIRST: px20 / pt40 / pb8, a 20px column, a 220-tall full-width picture at
 * r16, then the heading at 24/1.2 and the prose at 15/1.5. So `media` stops
 * meaning anything below lg — the art gets `order-first` in the right-hand
 * variant and the two columns become one.
 *
 * The designer named the second block "(duplicate content)": it repeats the
 * first block's heading and copy rather than drawing the process section, so
 * everything except the shape of it comes from the page data, not the frame.
 */
export function ServiceSplit({
  top, height, media, id, label, heading, image, imageAlt, imageFlip = false, imageCrop, children, footer,
}: {
  top: number
  height: number
  media: 'left' | 'right'
  id?: string
  label?: string
  heading: string
  image: string
  imageAlt: string
  /** Mirror the photo left to right, as the frame does. */
  imageFlip?: boolean
  /** The frame's placement of the photo in its box — see ImageCrop. */
  imageCrop?: ImageCrop
  /** The prose. Styled by the caller so each block can set its own rhythm. */
  children: React.ReactNode
  /** Optional row under the prose — the "Read More" link on the first block. */
  footer?: React.ReactNode
}) {
  const text = (
    <div className="flex w-full min-w-px flex-col items-start gap-[20px] lg:w-auto lg:flex-1 lg:gap-[11px]">
      {/* Figma draws this box 566x63 — one line of its PLACEHOLDER heading,
          which was shorter than the real ones. Keeping 566 did two bad things:

          1. Real headings wrapped to two lines. "What Is Hard Drive
             Destruction?" and "How Do We Destroy Hard Drives?" both broke in
             the middle. Asim asked for single lines, 22 Sep 2026.
          2. A FIXED width inside a flex row sets that column's min-content, so
             the row could not shrink to its container. It overflowed, and
             `justify-center` split the overflow both ways — which is why the
             photo on the media="left" blocks hung 48px off the LEFT EDGE of
             the screen. Asim saw that as "give some space on the left side of
             the image".

          `lg:w-full` lets the column size itself: 731px on the photo-right
          blocks and 821px on the photo-left ones, both comfortably wider than
          any heading here, and the row no longer overflows.

          NO min-h-63 ANY MORE — 23 Sep 2026. It centred a one-line heading in
          the frame's 63px box, which put 8.5px of empty box ABOVE the words.
          Now that the photo starts where the column starts (see `art` below),
          that 8.5px would show as the photo sitting higher than the heading.
          The 8.5px it left BELOW the words is kept as `lg:mb-[8.5px]`, so the
          heading-to-prose spacing on a one-line heading is exactly what it
          was (8.5 + the column's 11 gap). */}
      <h2 className="w-full font-sans text-[24px] font-semibold leading-[1.2] text-black max-lg:text-center lg:mb-[8.5px] lg:w-full lg:text-[40px] lg:leading-[1.15]">
        {inline(heading)}
      </h2>
      {children}
      {footer}
    </div>
  )

  /*
   * THE PHOTO IS EXACTLY AS TALL AS THE TEXT — Asim, 23 Sep 2026: "the image
   * start from the start of the text and end where the text end", for both
   * photos on every service page and the one on every industry page.
   *
   * Before this the photo-right one was a fixed 295px, centred against a text
   * column of 450-530px, so it floated in the middle with ~100px of prose
   * hanging above and below it. The photo-left one already stretched, but to
   * the SECTION, whose height carries the measure script's 10px of headroom —
   * so it overhung the text by 5px at each end.
   *
   * So the two columns now sit in their own row (below), and the row is as
   * tall as the text column, because the photo contributes no height of its
   * own: `fill` makes the <img> absolutely positioned, and at lg the wrapper
   * drops its 220px for `h-auto`. `items-stretch` then gives the photo the
   * row's height — heading top to last line, to the pixel, whatever the copy.
   * The section still centres the row, so the headroom is shared above and
   * below where nobody sees it. Below lg nothing changes: the phone frame's
   * 220-tall photo above the text.
   */
  /* The photo, object-cover in its own box: the whole art box by default, or
     the frame's larger, offset box when there is an `imageCrop`. */
  const pic = (sizes: string) => {
    const img = <Image src={image} alt={plain(imageAlt)} fill sizes={sizes} className={`object-cover ${imageFlip ? '-scale-x-100' : ''}`} />
    if (!imageCrop) return img
    const c = imageCrop
    return (
      <span className="absolute block" style={{
        left: `${(c.x / c.fw) * 100}%`, top: `${(c.y / c.fh) * 100}%`,
        width: `${(c.w / c.fw) * 100}%`, height: `${(c.h / c.fh) * 100}%`,
      }}>{img}</span>
    )
  }
  const art = media === 'right'
    ? (
      <div className="relative h-[220px] w-full overflow-hidden rounded-[16px] max-lg:order-first lg:h-auto lg:w-[568px] lg:shrink-0 lg:rounded-[20px]">
        {pic('(min-width: 1024px) 1200px, 200vw')}
      </div>
    )
    : (
      /* The row's own `lg:pl-[200px]` is the left breathing space; it only
         started working once the heading above stopped forcing the row to
         overflow. */
      <div className="relative h-[220px] w-full overflow-hidden rounded-[16px] lg:h-auto lg:w-auto lg:min-w-px lg:flex-1 lg:rounded-[20px]">
        {pic('(min-width: 1024px) 1400px, 200vw')}
      </div>
    )

  return (
    <Section
      top={top} height={height} label={label}
      className={`bg-mist px-[20px] pb-[8px] pt-[40px] lg:flex lg:items-center ${
        media === 'right'
          ? 'lg:px-[320px] lg:py-[100px]'
          /* pl was 80 and the photo was CUT OFF at the left edge of the
             screen. `--canvas-inset` is 130px (globals.css): the board is
             1920 wide but only its middle 1660 is ever shown, so the outer
             130px of the frame is cropped and any padding smaller than that
             puts content off-screen. 200 leaves 70px of visible gutter —
             Asim, 22 Sep 2026: "give some space of left side of the image".
             The photo-right variant above never had this problem because its
             320px padding already clears the inset by 190. */
          : 'lg:py-[60px] lg:pl-[200px] lg:pr-[310px]'
      }`}
    >
      {/* The anchor lives on an empty span so the section's own layout is
          untouched; the header is 140 tall, hence scroll-mt. */}
      {id && <span id={id} className="absolute -top-[140px] scroll-mt-[140px]" aria-hidden="true" />}
      {/* The row that makes the photo match the text — see `art` above. The
          gaps are the frame's: 80 photo-right (6197:4463), 110 photo-left
          (6173:4386). scripts/measure-service-pages.mjs measures the section
          child that holds the h2, which is now this row; the row is exactly
          the text column's height, so its numbers mean what they did. */}
      <div className={`flex w-full flex-col gap-[20px] lg:flex-row lg:items-stretch ${media === 'right' ? 'lg:gap-[80px]' : 'lg:gap-[110px]'}`}>
        {media === 'left' ? art : text}
        {media === 'left' ? text : art}
      </div>
    </Section>
  )
}
