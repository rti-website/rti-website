import 'server-only'
import { cache as perRequest } from 'react'
import { q } from '@/lib/db'
import { SITE } from '@/lib/site'

/**
 * Tracking — one place for all of it, 23 Sep 2026.
 *
 * Asim passed on the SEO specialist's brief ("add these things … in the way
 * it is mentioned"). What it asks for, and where each piece lives:
 *
 *   GTM, GA4, Google Ads IDs     Admin -> Settings -> Analytics & Tracking,
 *                                stored in settings.tracking (db/006)
 *   GTM on every public page     trackingBootstrap() below, emitted ONCE by
 *                                src/app/layout.tsx — never in page content
 *   UTM + click ID capture       the same bootstrap, into the rti_attr cookie
 *   Page context in dataLayer    page_view_custom, from the <meta name="rti:…">
 *                                tags buildMetadata() writes (src/lib/seo.ts)
 *   Per-post switches            posts.tracking_disabled / analytics_excluded /
 *                                custom_datalayer / custom_tracking_id, set in
 *                                the post editor's SEO & Tracking block
 *   Lead attribution             /api/leads reads the rti_attr cookie and
 *                                writes lead_attribution (db/006)
 *   generate_lead + Ads          trackLead() in src/components/client/track.ts
 *                                after a successful submission
 *
 * WHERE IT LOADS. GTM (or gtag.js) loads only on a production build of the
 * live site: NODE_ENV production, DEPLOY_ENV production and indexing on. The
 * dev server (staging, noindex) and `npm run dev` on a laptop never send
 * traffic into the real GA4 property — unless "Also load on the dev server"
 * is ticked in the admin, for testing in GTM Preview. Attribution capture
 * runs everywhere, because it is our own first-party data, not a tag.
 */

import { ATTRIBUTION_KEYS, cleanAttribution, type Attribution } from '@/lib/attribution'
export { ATTRIBUTION_KEYS, cleanAttribution, pickAttribution, type Attribution, type AttributionKey } from '@/lib/attribution'

/** The cookie: first party, 90 days, path=/, SameSite=Lax (the lead spec's terms). */
export const ATTR_COOKIE = 'rti_attr'
export const ATTR_MAX_AGE = 90 * 24 * 60 * 60

/**
 * COOKIE CONSENT. Two categories: Necessary, always on, and Analytics. The
 * choice is the `rti_consent` cookie ({ v: 1, a: true|false, t: ISO time }, a
 * necessary cookie, 12 months). The bootstrap below exposes it as
 *   window.rtiConsent = { necessary: true, analytics, decided, gpc, updatedAt }
 * and fires `rti:consent` on window whenever it changes (detail: the same
 * object). The visitor identification module reads both.
 *
 * 27 Oct 2026 (management): Analytics was OFF until the visitor clicked
 * Accept. Nothing loaded before that: no GTM, GA4 or Ads, no rti_attr cookie,
 * no visitor identification. Most visitors never touch the
 * banner, so Google never saw their visit or their ad click and their leads
 * arrived as direct/unknown.
 *
 * 4 Nov 2026 (management, Peter: "load tags on page load with Consent Mode v2
 * (US default granted), fire the lead event only on form success, and store
 * the gclid/UTM in the form"). Now:
 *   - Analytics is ON by default. Tags, rti_attr and visitor identification
 *     (when VISITOR_CAPTURE is on) start on page load. The banner is still
 *     shown until the visitor chooses, and Reject (or Analytics off in Customize) switches it
 *     all off: rti_attr and the Google cookies are deleted, and the page
 *     reloads without the tags.
 *   - Google Consent Mode v2 is set before GTM loads:
 *       gtag('consent', 'default', { ad_storage, analytics_storage,
 *                                    ad_user_data, ad_personalization })
 *     all 'granted', except a second, region-scoped default of all 'denied'
 *     for the EEA, the UK and Switzerland (Google applies it by the visitor's
 *     IP; those visitors are counted only once they Accept). A saved choice
 *     replaces both defaults, and every choice afterwards is sent as
 *     gtag('consent', 'update', …).
 *   - Global Privacy Control (navigator.globalPrivacyControl) still counts as
 *     Analytics declined, and that browser is not shown the banner.
 * With Analytics declined the visit's attribution is still held in
 * sessionStorage (`rti_attr_held`) and sent with a form the visitor submits.
 * The banner (src/components/client/CookieConsent.tsx) was removed on 18 Nov
 * 2026 (management). Nothing calls rtiSetConsent now; the default (granted),
 * a choice saved before then, and GPC still apply.
 */
export const CONSENT_COOKIE = 'rti_consent'
export const CONSENT_MAX_AGE = 365 * 24 * 60 * 60
export const CONSENT_EVENT = 'rti:consent'
export const ATTR_HELD_KEY = 'rti_attr_held'
/** Where Consent Mode starts denied: the EEA, the UK and Switzerland (ISO 3166-1 alpha-2). */
export const CONSENT_DENIED_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
  'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO', 'GB', 'CH',
] as const

/**
 * A number Google Ads swaps for a Google forwarding number, so calls from ad
 * visitors count as conversions (Google Ads "calls from website", 27 Sep
 * 2026). `number` is the number AS THE SITE SHOWS IT, `label` the call
 * conversion action's label. Each becomes, after the Ads tag:
 *   gtag('config', 'AW-11155126235/<label>', { phone_conversion_number: '<number>' })
 */
export type CallNumber = { number: string; label: string }

export type TrackingSettings = {
  gtmEnabled: boolean
  gtmId: string
  ga4Id: string
  adsConversionId: string
  adsConversionLabel: string
  callNumbers: CallNumber[]
  loadOnStaging: boolean
}

export const TRACKING_DEFAULTS: TrackingSettings = {
  gtmEnabled: true,
  gtmId: 'GTM-WXH55D9',
  ga4Id: '',
  adsConversionId: '',
  adsConversionLabel: '',
  callNumbers: [],
  loadOnStaging: false,
}

/** How many call numbers the admin takes. The site shows two (MN, WI). */
export const MAX_CALL_NUMBERS = 6

/** A phone number as a page shows it: digits and + ( ) - . spaces, 10 or 11 digits. */
export function validCallNumber(v: string): boolean {
  const digits = v.replace(/\D/g, '')
  return /^[+()\d.\s-]{10,24}$/.test(v) && (digits.length === 10 || (digits.length === 11 && digits.startsWith('1')))
}

/** The saved rows: trimmed, fully empty rows dropped, invalid rows dropped, at most MAX_CALL_NUMBERS. */
export function cleanCallNumbers(raw: unknown): CallNumber[] {
  if (!Array.isArray(raw)) return []
  const out: CallNumber[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const o = r as Record<string, unknown>
    const number = typeof o.number === 'string' ? o.number.trim().replace(/\s+/g, ' ') : ''
    const label = typeof o.label === 'string' ? o.label.trim() : ''
    if (validCallNumber(number) && TRACKING_FORMATS.adsConversionLabel.test(label)) out.push({ number, label })
    if (out.length >= MAX_CALL_NUMBERS) break
  }
  return out
}

/** Format checks, shared by the admin route and the reader. Empty is allowed. */
export const TRACKING_FORMATS = {
  gtmId: /^GTM-[A-Z0-9]{4,12}$/,
  ga4Id: /^G-[A-Z0-9]{4,15}$/,
  adsConversionId: /^AW-\d{6,15}$/,
  adsConversionLabel: /^[A-Za-z0-9_-]{4,40}$/,
} as const

/**
 * A value as it will be stored: trimmed, upper case for the IDs, and the
 * Google Ads conversion ID given its "AW-" prefix when it is missing. Google
 * Ads shows the ID as a bare number on the conversion action's own page
 * ("Conversion ID: 11155126235") and only as AW-11155126235 in the tag
 * snippet, so both are taken (Asim, 27 Sep 2026: "why this id is not
 * working" after pasting the number).
 */
export function normaliseTrackingValue(k: keyof typeof TRACKING_FORMATS, raw: unknown): string {
  const v = typeof raw === 'string' ? raw.trim() : ''
  if (k === 'adsConversionLabel') return v
  const up = v.toUpperCase()
  return k === 'adsConversionId' && /^\d{6,15}$/.test(up) ? `AW-${up}` : up
}

export function cleanTracking(raw: unknown): TrackingSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const s = (k: keyof typeof TRACKING_FORMATS) => {
    const up = normaliseTrackingValue(k, r[k])
    return TRACKING_FORMATS[k].test(up) ? up : ''
  }
  return {
    gtmEnabled: r.gtmEnabled !== false,
    gtmId: s('gtmId'),
    ga4Id: s('ga4Id'),
    adsConversionId: s('adsConversionId'),
    adsConversionLabel: s('adsConversionLabel'),
    callNumbers: cleanCallNumbers(r.callNumbers),
    loadOnStaging: r.loadOnStaging === true,
  }
}

/*
 * A build renders ~430 pages and each reads this, so during the build each
 * worker reads it once. After the build a page is only re-rendered when the
 * admin revalidates it, and it must then see what was just saved — a
 * process-wide copy would hand it the old IDs (the same trap posts-db.ts fell
 * into). So at run time it is read per request, shared by that request's
 * layout and page through React's cache().
 */
const BUILD = process.env.NEXT_PHASE === 'phase-production-build'
let kept: Promise<TrackingSettings> | null = null

const readSettings = perRequest(async (): Promise<TrackingSettings> => {
  try {
    const rows = await q<{ value: unknown }>(`SELECT value FROM settings WHERE key = 'tracking'`)
    if (rows[0]) return cleanTracking(rows[0].value)
  } catch {
    // No database (a clone, a CI build): the defaults, which are the live
    // site's own container.
  }
  return TRACKING_DEFAULTS
})

export function trackingSettings(): Promise<TrackingSettings> {
  return BUILD ? (kept ??= readSettings()) : readSettings()
}

/** What the page actually loads, after the environment rules above. */
export type TrackingRuntime = {
  /** Load GTM. */
  gtm: string | null
  /** Load gtag.js directly — only when GTM is off but GA4/Ads IDs are set. */
  gtag: boolean
  /**
   * Send to the GA4 ID set in the admin directly, beside GTM (1 Oct 2026).
   * Management's GA4 property (G-13FJ6FH9J8) is not the one the GTM
   * container feeds (G-95GWN35JEP), and Asim chose to have the site send to
   * it itself rather than change GTM. Page views come from its own config;
   * cta_click is sent to it with send_to, so nothing reaches the GTM
   * property twice. Do not also add this ID to GTM: it would count twice.
   */
  ga4Direct: boolean
  ga4Id: string
  adsId: string
  adsLabel: string
  /** Call numbers to hand to Google Ads, only when there is an Ads ID to go with them. */
  calls: CallNumber[]
}

export async function trackingRuntime(): Promise<TrackingRuntime> {
  const t = await trackingSettings()
  const live = process.env.NODE_ENV === 'production'
    && (process.env.DEPLOY_ENV ?? 'production') === 'production'
    && !SITE.noindex
  const allowed = live || (t.loadOnStaging && process.env.NODE_ENV === 'production')
  const gtm = allowed && t.gtmEnabled && t.gtmId ? t.gtmId : null
  return {
    gtm,
    gtag: allowed && !gtm && Boolean(t.ga4Id || t.adsConversionId),
    ga4Direct: allowed && Boolean(gtm && t.ga4Id),
    ga4Id: t.ga4Id,
    adsId: t.adsConversionId,
    adsLabel: t.adsConversionLabel,
    calls: t.adsConversionId ? t.callNumbers : [],
  }
}

/**
 * The one inline script in <head>. Plain ES2017, no framework, ~2 KB.
 * Its tags load late on purpose: see LATER_MS below.
 *
 *  1. dataLayer exists before anything else runs.
 *  2. Attribution: any campaign parameter on this URL replaces the cookie
 *     (latest click wins). With none, a first visit still records its
 *     landing page and outside referrer, so a direct or organic lead is not
 *     blank; a later campaign click overwrites it.
 *  3. The IDs go into dataLayer as rti_ga4_id / rti_ads_conversion_id /
 *     rti_ads_conversion_label, so GTM tags read them from the CMS rather
 *     than having them typed into GTM twice. rti_ads_conversion_number is the
 *     ID without "AW-", which is the form GTM's Google Ads conversion tag
 *     asks for.
 *  4. Once the document is parsed (the page's <meta name="rti:…"> tags are
 *     then all present): page_view_custom, then GTM, unless this page has
 *     tracking switched off.
 *
 * window.__rtiPageView is exposed so the client component can repeat step 4's
 * page view on in-app navigations, which do not re-run this script.
 *
 * TAP TO CALL (27 Sep 2026): one delegated click listener on the document,
 * in the capture phase so it runs before the phone app takes over. A tap on
 * any tel: link pushes `click_to_call` to the data layer and sends the number,
 * page and link text to /api/call-click/ with sendBeacon, which survives the
 * page being left. See src/app/api/call-click/route.ts for what is kept.
 *
 * CTA CLICKS (1 Oct 2026, management's "CTA Tracking Specification"). One
 * more delegated capture-phase listener: a click on a link or button whose
 * visible text is one of the four site-wide calls to action pushes
 *   { event: 'cta_click', cta_label: '<the label>', page: '<path>' }
 * and, when the GA4 ID is sent to directly, gtag('event', 'cta_click', …)
 * to that ID. Exactly one event per click: one listener, the nearest link or
 * button. Labels: Schedule a Pickup, Get a Quote, Contact Us, and Call Us
 * Now, which the site has as every tel: link (Asim's choice; there is no
 * button with that text). Matched on the text as shown, ignoring case,
 * spacing and arrows, so it works wherever the buttons appear, including
 * pages built later. Navigation and dialing are untouched.
 *
 * CALLS FROM WEBSITE (27 Sep 2026). After the Ads tag, one
 *   gtag('config', 'AW-…/<label>', { phone_conversion_number: '<number>' })
 * per number set under Google & Tracking. With GTM off they follow the site's
 * own `gtag('config', AW-…)`. With GTM on they go through the same standard
 * gtag shim (window.gtag pushes `arguments` onto the dataLayer) and are read
 * by the Google tag GTM loads for the Ads account (the live container has one
 * for AW-11155126235, checked 27 Sep 2026). Google then swaps the number on
 * the page for a forwarding number for visitors who came from an ad, and
 * counts their calls. Only where the tags load at all (the live site, or dev
 * with "Also load on the dev server" ticked), and not on pages with tracking
 * switched off.
 */
export function trackingBootstrap(rt: TrackingRuntime): string {
  const C = JSON.stringify({
    gtm: rt.gtm, gtag: rt.gtag, ga4d: rt.ga4Direct, ga4: rt.ga4Id, ads: rt.adsId, label: rt.adsLabel, calls: rt.calls,
    keys: ATTRIBUTION_KEYS, cookie: ATTR_COOKIE, maxAge: ATTR_MAX_AGE,
    consent: CONSENT_COOKIE, consentAge: CONSENT_MAX_AGE, held: ATTR_HELD_KEY, event: CONSENT_EVENT, eea: CONSENT_DENIED_REGIONS,
  }).replace(/</g, '\\u003c')
  return `(function(){var C=${C},w=window,d=document;w.dataLayer=w.dataLayer||[];w.__rtiTracking=C;
var sec=location.protocol==='https:'?';Secure':'',host=location.hostname.replace(/^www\\./,'');
function rc(n){var m=d.cookie.match(new RegExp('(?:^|;\\\\s*)'+n+'=([^;]*)'));if(!m)return null;try{return JSON.parse(decodeURIComponent(m[1]))}catch(e){return null}}
function kill(n){d.cookie=n+'=;max-age=0;path=/';d.cookie=n+'=;max-age=0;path=/;domain=.'+host}
var gpc=navigator.globalPrivacyControl===true,saved=rc(C.consent);if(!saved||typeof saved.a!=='boolean')saved=null;
var cs={necessary:true,analytics:!gpc&&(saved?saved.a:true),decided:!!saved||gpc,gpc:gpc,updatedAt:saved?saved.t||null:null};w.rtiConsent=cs;
w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};function cm(g){return{ad_storage:g,analytics_storage:g,ad_user_data:g,ad_personalization:g}}
w.gtag('consent','default',cm(cs.analytics?'granted':'denied'));if(!saved&&!gpc){var rd=cm('denied');rd.region=C.eea;w.gtag('consent','default',rd)}
function writeAttr(a){if(a)d.cookie=C.cookie+'='+encodeURIComponent(JSON.stringify(a))+';max-age='+C.maxAge+';path=/;SameSite=Lax'+sec}
try{var p=new URLSearchParams(location.search),hit={},any=false;C.keys.forEach(function(k){var v=p.get(k);if(v){hit[k]=v.slice(0,200);any=true}});
var cur=rc(C.cookie),held=null;try{held=JSON.parse(sessionStorage.getItem(C.held)||'null')}catch(e){}
var base=cs.analytics?cur:(held||cur);
if(any||!base){var a=any?hit:{};a.landing_page=(location.origin+location.pathname+location.search).slice(0,500);var r=d.referrer;
if(r){try{if(new URL(r).host!==location.host)a.referrer=r.slice(0,500)}catch(e){}}a.captured_at=new Date().toISOString();base=a}
if(cs.analytics){if(base!==cur)writeAttr(base)}else{try{sessionStorage.setItem(C.held,JSON.stringify(base))}catch(e){}if(cs.decided&&cur)kill(C.cookie)}
w.__rtiAttr=base}catch(e){}
w.dataLayer.push({rti_ga4_id:C.ga4,rti_ads_conversion_id:C.ads,rti_ads_conversion_number:(C.ads||'').replace(/^AW-/,''),rti_ads_conversion_label:C.label});
d.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('a[href^="tel:"]'):null;if(!t)return;var n=t.getAttribute('href').slice(4),b=JSON.stringify({number:n,page:location.href,label:(t.textContent||'').trim().slice(0,80),attr:w.__rtiAttr||null});
w.dataLayer.push({event:'click_to_call',phone_number:n,page_url:location.href});try{if(navigator.sendBeacon)navigator.sendBeacon('/api/call-click/',new Blob([b],{type:'application/json'}));else fetch('/api/call-click/',{method:'POST',headers:{'content-type':'application/json'},body:b,keepalive:true})}catch(x){}},true);
var CTA={'schedule a pickup':'Schedule a Pickup','get a quote':'Get a Quote','contact us':'Contact Us','call us now':'Call Us Now'};
d.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target.closest('a,button'):null;if(!t||meta('rti:tracking')==='off')return;
var l=CTA[((t.getAttribute('data-cta')||t.innerText||t.textContent||'')+'').toLowerCase().replace(/[^a-z ]+/g,' ').replace(/\\s+/g,' ').trim()];
if(!l&&t.matches('a[href^="tel:"]'))l='Call Us Now';if(!l)return;var pg=location.pathname;
w.dataLayer.push({event:'cta_click',cta_label:l,page:pg});if(cs.analytics&&(C.ga4d||(C.gtag&&C.ga4))&&typeof w.gtag==='function')w.gtag('event','cta_click',{send_to:C.ga4,cta_label:l,page:pg})},true);
function meta(n){var e=d.querySelector('meta[name="'+n+'"]');return e?e.getAttribute('content'):null}
w.__rtiPageView=function(){var ev={event:'page_view_custom',page_type:meta('rti:page-type')||'page',page_name:meta('rti:page-name')||d.title,
page_category:meta('rti:page-category')||'',page_url:location.href,analytics_excluded:meta('rti:analytics')==='exclude',tracking_disabled:meta('rti:tracking')==='off'};
var id=meta('rti:tracking-id');if(id)ev.custom_tracking_id=id;var x=meta('rti:datalayer');if(x){try{var o=JSON.parse(x);for(var k in o)if(!(k in ev))ev[k]=o[k]}catch(e){}}
w.dataLayer.push(ev)};
var loaded=false,started=false;
function tags(){if(loaded||!cs.analytics||meta('rti:tracking')==='off')return;loaded=true;
if(C.gtm){w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});var j=d.createElement('script');j.async=true;
j.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(C.gtm);d.head.appendChild(j)}
else if(C.gtag){var g=d.createElement('script');g.async=true;
g.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(C.ga4||C.ads);d.head.appendChild(g);w.gtag('js',new Date());
if(C.ga4)w.gtag('config',C.ga4);if(C.ads)w.gtag('config',C.ads)}
if(C.ga4d){w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};var h=d.createElement('script');h.async=true;
h.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(C.ga4);d.head.appendChild(h);w.gtag('js',new Date());w.gtag('config',C.ga4)}
if((C.gtm||C.gtag)&&C.ads&&C.calls.length){w.gtag=w.gtag||function(){w.dataLayer.push(arguments)};
C.calls.forEach(function(c){w.gtag('config',C.ads+'/'+c.label,{phone_conversion_number:c.number})})}}
w.rtiSetConsent=function(analytics){var v=!!analytics&&!gpc,was=loaded,t=new Date().toISOString();
d.cookie=C.consent+'='+encodeURIComponent(JSON.stringify({v:1,a:v,t:t}))+';max-age='+C.consentAge+';path=/;SameSite=Lax'+sec;
cs.analytics=v;cs.decided=true;cs.updatedAt=t;w.gtag('consent','update',cm(v?'granted':'denied'));
if(v){writeAttr(w.__rtiAttr);try{sessionStorage.removeItem(C.held)}catch(e){}if(started)tags()}
else{try{if(w.__rtiAttr)sessionStorage.setItem(C.held,JSON.stringify(w.__rtiAttr))}catch(e){}kill(C.cookie);d.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();if(/^(_ga|_gid|_gat|_gcl_|_uet|_fbp|_clck|_clsk|MUID)/.test(n))kill(n)})}
try{w.dispatchEvent(new CustomEvent(C.event,{detail:{necessary:true,analytics:cs.analytics,decided:true,gpc:gpc}}))}catch(e){}
return{reload:was&&!v}};
var later=[],fired=false,EV=['pointerdown','keydown','touchstart','scroll','wheel'];
function fire(){if(fired)return;fired=true;EV.forEach(function(e){w.removeEventListener(e,fire,{passive:true})});later.splice(0).forEach(function(f){try{f()}catch(e){}})}
w.__rtiLater=function(f){if(fired)f();else later.push(f)};EV.forEach(function(e){w.addEventListener(e,fire,{passive:true})});
function arm(){setTimeout(fire,${LATER_MS})}if(d.readyState==='complete')arm();else w.addEventListener('load',arm);
function start(){started=true;w.__rtiPageView();w.__rtiLater(tags)}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start);else start()})();`
}

/**
 * WHEN THE TAGS LOAD (11 Dec 2026, PageSpeed). GTM (and with it GA4, Google
 * Ads, Clarity), the direct GA4 tag and the Tawk.to chat are third party
 * scripts that kept the phone's main thread busy for about two seconds while
 * the page was still loading: PageSpeed mobile 78, Total Blocking Time in the
 * red. They now start on the visitor's first tap, scroll, wheel or key press,
 * or LATER_MS after the page has loaded, whichever comes first
 * (window.__rtiLater). Everything that happens before that still counts: the
 * page view, CTA clicks, tap to call and lead events are pushed onto the
 * dataLayer straight away and GTM processes the queue when it loads, and the
 * rti_attr cookie is written at once as before. A visitor who leaves within
 * five seconds without touching the page is not seen by GA4.
 */
export const LATER_MS = 5000

/**
 * The attribution cookie, read on the server. /api/leads calls this with the
 * request's Cookie header: the browser sends rti_attr with the form post, so
 * a lead submitted days later, on another page, still carries the click that
 * brought the visitor — and it works for a form posted before hydration too.
 * Only known keys, every value capped: it is visitor-controlled input.
 */
export function readAttribution(cookieHeader: string | null): Attribution | null {
  if (!cookieHeader) return null
  const m = cookieHeader.match(new RegExp(`(?:^|;\\s*)${ATTR_COOKIE}=([^;]*)`))
  if (!m?.[1]) return null
  try { return cleanAttribution(JSON.parse(decodeURIComponent(m[1]))) } catch { return null }
}
