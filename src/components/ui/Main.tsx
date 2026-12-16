import { Children, createElement, Fragment, type CSSProperties, type ReactNode } from 'react'
import { content, isPreview } from '@/lib/page-content'
import type { AddedSection } from '@/lib/content-patch'
import { AddedSectionView, hasContent } from './AddedSections'

/**
 * <main> with room for the sections a content writer adds (Admin -> Pages,
 * 16 Dec 2026: "they want to add sections between sections and at the end,
 * on the full website, not just location pages").
 *
 * SLOTS. Every block directly inside <Main> is a place a section can go
 * before: slot "m0" is before the first block, "m3" before the fourth, "m$"
 * after the last. The homepage's lower half is one positioned wrapper, so it
 * is an <Insertable scope="h"> of its own with slots "h0", "h1"... A slot
 * past the end (the page lost a block since) falls back to the end. In the
 * admin's preview each slot is marked with an empty <template data-slot>, so
 * the editor can offer "Add a section here" at the right height.
 *
 * NOTHING ADDED, NOTHING CHANGES: with no sections for the page this renders
 * the same <main> it replaces, byte for byte (checked on every prerendered
 * page, 16 Dec 2026).
 *
 * WHERE THE PAGE IS DRAWN TO THE DESIGN (the 1920 board, at lg and up),
 * sections sit at fixed heights, so an added section cannot just push the
 * rest down. The blocks after each added group are wrapped in one
 * `.ins-seg`, and LAYOUT (below) measures each added group, places it at the
 * height of the block it goes before and moves everything after it down by
 * its height, then makes the board taller by the total; what follows the
 * host on the board (a footer drawn outside <main>) moves down by the total
 * too. It runs inline, as
 * the page is parsed (before it is painted), and again when the window, the
 * fonts or a picture change a height. Below lg, and on pages that flow (the
 * location pages), the wrappers are display: contents and the added sections
 * are plain blocks in the page: nothing to measure.
 */
type Props = { children: ReactNode; className?: string; style?: CSSProperties }

export async function Main(props: Props) {
  return <Insertable {...props} as="main" scope="m" />
}

const SLOT = /^([a-z])(\d+|\$)$/

export async function Insertable({ children, as, scope, ...rest }: Props & { as: 'main' | 'div'; scope: string }) {
  const [doc, preview] = await Promise.all([content('page-sections'), isPreview()])
  const list = ((doc as { SECTIONS?: AddedSection[] }).SECTIONS ?? []).filter(hasContent)
  // Mine: my scope's slots, and (on <Main>) anything with no slot it could find.
  const mine = list.filter((s) => {
    const m = SLOT.exec(s.at)
    return m ? m[1] === scope : scope === 'm'
  })
  if (!mine.length && !preview) return createElement(as, rest, children)

  const kids = Children.toArray(children)
  const at = (i: number) => mine.filter((s) => {
    const m = SLOT.exec(s.at)
    if (!m) return false
    return m[2] === '$' ? false : Number(m[2]) === i
  })
  const atEnd = mine.filter((s) => {
    const m = SLOT.exec(s.at)
    return !m || m[2] === '$' || Number(m[2]) >= kids.length
  })

  const out: ReactNode[] = []
  let seg: ReactNode[] = []
  let segs = 0
  const close = () => {
    if (!seg.length) return
    out.push(segs === 0 ? <Fragment key="s0">{seg}</Fragment> : <div key={`s${segs}`} className="ins-seg" data-ins-seg="">{seg}</div>)
    seg = []
    segs++
  }
  kids.forEach((kid, i) => {
    const here = at(i)
    if (here.length) {
      close()
      out.push(<Group key={`g${i}`} items={here} />)
    }
    // After the sections already there: one added at this slot goes after them.
    if (preview) seg.push(<template key={`t${i}`} data-slot={`${scope}${i}`} />)
    seg.push(kid)
  })
  close()
  if (preview) out.push(<template key="tend" data-slot={`${scope}$`} />)
  if (atEnd.length) out.push(<Group key="gend" items={atEnd} />)
  const any = mine.length > 0
  return createElement(as, rest, ...out,
    any ? <script key="ins" dangerouslySetInnerHTML={{ __html: LAYOUT }} /> : null)
}

function Group({ items }: { items: AddedSection[] }) {
  return (
    <div className="ins-block" data-ins-block="">
      {items.map((s, i) => <AddedSectionView key={s.id || i} s={s} />)}
    </div>
  )
}

/**
 * Places the added groups on the board (see the note at the top). Plain
 * ES2017, no dependencies; one copy per host, sharing one list of hosts so
 * an inner host (the homepage's lower half) is laid out before <main>.
 */
const LAYOUT = `(function(){var h=document.currentScript.parentElement,R=window.__rtiIns||(window.__rtiIns=[]);
function kids(e){return Array.prototype.filter.call(e.children,function(c){return c.tagName!=='SCRIPT'&&c.tagName!=='TEMPLATE'})}
function edge(e,top){var r=e.getBoundingClientRect(),c=kids(e);if(r.height>0||!c.length)return top?r.top:r.bottom;var v=top?Infinity:-Infinity;c.forEach(function(x){var y=edge(x,top);v=top?Math.min(v,y):Math.max(v,y)});return v}
function run(){var all=kids(h),blocks=all.filter(function(e){return e.hasAttribute('data-ins-block')}),segs=all.filter(function(e){return e.hasAttribute('data-ins-seg')});
segs.forEach(function(g){g.style.translate=''});blocks.forEach(function(b){b.style.top=''});
var cv=h.closest('.design-canvas'),total=0;
var board=cv&&!cv.classList.contains('design-canvas--flow')&&blocks.length&&getComputedStyle(blocks[0]).position==='absolute';
if(board){var hr=h.getBoundingClientRect(),k=(hr.width/(h.offsetWidth||hr.width))||1,ys=[];
blocks.forEach(function(b){var i=all.indexOf(b),n=all[i+1];
if(n&&!n.hasAttribute('data-ins-block')){ys.push((edge(n,true)-hr.top)/k);return}
var m=-Infinity;for(var j=0;j<i;j++){if(!all[j].hasAttribute('data-ins-block'))m=Math.max(m,edge(all[j],false))}
ys.push(m===-Infinity?0:(m-hr.top)/k)});
blocks.forEach(function(b,i){b.style.top=(ys[i]+total)+'px';total+=b.getBoundingClientRect().height/k;
var n=all[all.indexOf(b)+1];if(n&&n.hasAttribute('data-ins-seg'))n.style.translate='0 '+total+'px'})}
h.setAttribute('data-ins-total',String(total));
for(var n=h.nextElementSibling;n;n=n.nextElementSibling){if(n.tagName==='SCRIPT'||n.hasAttribute('data-ins-seg')||n.hasAttribute('data-ins-block'))continue;n.style.translate=total?'0 '+total+'px':''}
if(cv){if(cv.dataset.insH===undefined)cv.dataset.insH=cv.style.getPropertyValue('--canvas-h');var t=0;
cv.querySelectorAll('[data-ins-total]').forEach(function(x){t+=Number(x.getAttribute('data-ins-total'))||0});
if(cv.dataset.insH)cv.style.setProperty('--canvas-h',t?'calc('+cv.dataset.insH+' + '+t+'px)':cv.dataset.insH)}}
R.push(run);run();
if(!window.__rtiInsOn){window.__rtiInsOn=1;var q=0,all=function(){if(q)return;q=requestAnimationFrame(function(){q=0;window.__rtiIns.forEach(function(f){f()})})};
addEventListener('resize',all);addEventListener('load',all);if(document.fonts)document.fonts.ready.then(all);
if(window.ResizeObserver){window.__rtiInsRO=new ResizeObserver(all)}}
if(window.__rtiInsRO)Array.prototype.forEach.call(h.querySelectorAll(':scope>[data-ins-block]'),function(b){window.__rtiInsRO.observe(b)})})()`
