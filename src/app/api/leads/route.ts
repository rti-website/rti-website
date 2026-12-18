import { NextResponse, after } from 'next/server'
import { one } from '@/lib/db'
import { mailConfigured, notifyAddress, notifyRecipients, sendMail } from '@/lib/mail'
import { toE164 } from '@/lib/phone'
import { stateCode } from '@/lib/us-address'
import { FORM, SERVICE_INTEREST, matchService } from '@/data/contact'
import { fail, formDone, readBody } from '@/lib/form-post'
import { residentialReplyHtml, residentialReplyText } from '@/data/emails'
import { publishedContent } from '@/lib/page-content'
import { ATTRIBUTION_KEYS, cleanAttribution, pickAttribution, readAttribution } from '@/lib/tracking'
import { leadNotification } from '@/lib/lead-email'
import { locateLead } from '@/lib/lead-location'
import { isLeadFormKey, leadFormKey } from '@/lib/lead-forms'
import { COMPANY_INVALID_MESSAGE, isPlaceholderCompany } from '@/lib/company-name'
import { visitorIdFrom } from '@/lib/visitor/consent'
import { convertVisitor } from '@/lib/visitor/leads'
import { recordRoute, routeDetails, routeLead, routeRecipients } from '@/lib/lead-route-apply'

/**
 * Where the public forms post — the first public endpoint in the build.
 *
 * Until 21 Sep 2026 every form on this site called preventDefault() and did
 * nothing else: three of them carried a TODO saying so, the `leads` table had
 * existed since 001_init.sql with nothing ever writing to it, and the admin's
 * Leads screen read a table that could only ever be empty. A visitor filling in
 * the contact form got no error and no reply, because their enquiry went
 * nowhere at all. This closes that.
 *
 * ORDER MATTERS: write the row, THEN try to mail. The database is the record;
 * the email is a notification about it. If SMTP is down, the enquiry is still
 * captured and shows up in the admin, and the visitor still sees a thank-you.
 * The reverse order loses enquiries whenever mail has a bad minute.
 *
 * Dynamic by design, like the admin routes — a route handler is not wrapped by
 * app/layout.tsx, so `dynamic = 'error'` (CLAUDE.md rule 2) does not apply and
 * nothing about the prerendered public pages changes. See lib/admin-route.ts.
 */

/** Cap every field. A form post is untrusted input, not a document store. */
const LIMITS: Record<string, number> = {
  name: 120, email: 200, phone: 40, company: 160, message: 5000,
  address: 200, city: 80, state: 80, zip: 20, item: 80, audience: 40, referral: 80,
  firstName: 60, lastName: 60, service: 300,
}

/**
 * The contact form's rules — the lead-form spec Asim sent on 23 Sep 2026
 * ("2.1 Visible fields"; the table is in src/data/contact.ts above FORM).
 * Applied when a post carries firstName/lastName, which only that form sends;
 * the other forms keep the looser checks below. The browser runs the same
 * rules first (ContactForm), but this is the copy that decides.
 *
 * Returns the cleaned values, or the field that failed and why — the form
 * focuses that field and shows the message.
 */
type ContactCopy = Pick<Awaited<ReturnType<typeof publishedContent<'contact'>>>, 'FORM' | 'SERVICE_INTEREST'>

/** The published contact copy; the code's own if it cannot be read, so a
 *  database hiccup never costs an enquiry here (the insert below reports it). */
async function contactCopy(): Promise<ContactCopy> {
  try {
    return await publishedContent('contact')
  } catch (err) {
    console.error('[leads] contact copy not read, using the defaults:', (err as Error).message)
    return { FORM, SERVICE_INTEREST }
  }
}

/*
 * `copy` is the contact page's copy as PUBLISHED in Admin -> Pages (the
 * visitor saw that version): the error messages, the consent line stored with
 * the lead, and the service list. Two things stay on the code's own values so
 * that renaming a label never breaks them: "Is it for?" posts its value as
 * written in src/data/contact.ts (see AUDIENCES in ContactForm), and a service
 * is recognised under its edited or its original name (matchService).
 */
function validateSpecForm(p: Payload, copy: ContactCopy):
  | { ok: true; name: string; phone: string; zip: string; service: string; message: string | null; details: Record<string, string> }
  | { ok: false; field: string; error: string } {
  const E = copy.FORM.errors
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  const first = str(p.firstName)
  const last = str(p.lastName)
  if (first.length < 2 || first.length > 60) return { ok: false, field: 'firstName', error: E.firstName }
  if (last.length < 2 || last.length > 60) return { ok: false, field: 'lastName', error: E.lastName }

  const phone = toE164(str(p.phone))
  if (!phone) return { ok: false, field: 'phone', error: E.phone }

  // Required since 23 Sep 2026 (Asim: "make optional only the address and
  // message, other things are compulsory"). The messages match ContactForm's.
  // Business only since 24 Sep 2026: the form does not show Company Name for
  // a Residential enquiry, so it is only required for the rest.
  if (str(p.audience) !== 'Residential' && !str(p.company)) return { ok: false, field: 'company', error: E.company }
  // A stand-in such as "TEST", "N/A" or "unavailable" (29 Oct 2026, src/lib/company-name.ts).
  if (str(p.audience) !== 'Residential' && isPlaceholderCompany(str(p.company))) return { ok: false, field: 'company', error: E.companyInvalid ?? COMPANY_INVALID_MESSAGE }
  // The street address too since 1 Oct 2026 (Asim). `??` covers copy saved
  // in the admin before the message existed.
  if (!str(p.address)) return { ok: false, field: 'address', error: E.address ?? 'Please enter your street address.' }
  if (!str(p.city)) return { ok: false, field: 'city', error: E.city }
  // Stored as the postal code ("Minnesota" -> "MN"), so every lead reads alike.
  const state = stateCode(str(p.state))
  if (!state) return { ok: false, field: 'state', error: E.usState }
  const zip = str(p.zip)
  if (!/^\d{5}$/.test(zip)) return { ok: false, field: 'zip', error: E.zipCode }
  // Whether the ZIP matches the city is NOT checked here. The form points out
  // a mismatch and offers the fix, but a real enquiry is never refused over
  // it: the table can be out of date, and towns go by more than one name.

  // Picked from the list or typed (editable since 24 Sep 2026, Asim). A typed
  // value that is one of the listed services, in any capitalisation, is saved
  // as that service so the Lead Hub can still route on it; anything else is
  // kept as the visitor wrote it.
  // Several since 30 Sep 2026 (ServicePicker posts them joined with ", "):
  // each is matched on its own, repeats dropped.
  const picks: string[] = []
  for (const part of str(p.service).split(',')) {
    const wanted = part.replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!wanted) continue
    const hit = matchService(copy.SERVICE_INTEREST, wanted) ?? wanted
    if (!picks.some((x) => x.toLowerCase() === hit.toLowerCase())) picks.push(hit)
  }
  const service = picks.join(', ').slice(0, 300)
  if (!service) return { ok: false, field: 'service', error: E.recycle }

  // How did you hear about us? Required since 1 Oct 2026 (Asim). Any answer
  // is kept as given (the details loop below saves it as `referral`).
  if (!str(p.referral)) return { ok: false, field: 'referral', error: E.heard ?? 'Please tell us how you heard about us.' }

  const message = str(p.message) || null
  if (message && message.length > FORM.messageMax) {
    return { ok: false, field: 'message', error: E.tooLong.replace('{max}', String(FORM.messageMax)) }
  }

  if (p.consent !== true) return { ok: false, field: 'consent', error: E.consent }

  const details: Record<string, string> = {
    firstName: first,
    lastName: last,
    consent: copy.FORM.consent,
    consentAt: new Date().toISOString(),
  }
  details.service = service
  // Address fields and "Is it for?" — back on the form 23 Sep 2026. Stored in
  // `details` with the rest (the leads table has no columns for them).
  for (const key of ['address', 'city'] as const) {
    const v = str(p[key]).slice(0, LIMITS[key] ?? 120)
    if (v) details[key] = v
  }
  details.state = state
  details.zip = zip
  const audience = str(p.audience)
  if ((FORM.audiences as readonly string[]).includes(audience)) details.audience = audience
  details.referral = str(p.referral).slice(0, LIMITS.referral ?? 80)
  return { ok: true, name: `${first} ${last}`, phone, zip, service, message, details }
}

const TYPES = ['contact', 'quote', 'download', 'callback'] as const
type LeadType = (typeof TYPES)[number]

type Payload = Record<string, unknown> & { type?: string; website?: string }

function clean(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim().slice(0, max)
  return s.length ? s : null
}

/* A dumb-but-effective throttle: same IP, more than 5 posts in 10 minutes.
   In-memory, so it resets on deploy and does not survive more than one process.
   That is fine for what it is — a speed bump in front of a form, not a WAF.
   If this ever needs to be real, it belongs in nginx or Cloudflare, not here. */
const hits = new Map<string, number[]>()
const WINDOW_MS = 10 * 60 * 1000
const MAX_IN_WINDOW = 5

function tooMany(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) hits.clear()
  return recent.length > MAX_IN_WINDOW
}

/**
 * A plain form post (no script yet — see src/lib/form-post.ts) carries the raw
 * fields, where the script sends them already shaped. Shape them the same way
 * so the rules below see one payload whichever way it arrived.
 */
function fromForm(p: Payload, from: string | null): Payload {
  const out: Payload = { ...p }
  // A ticked checkbox posts its value ("yes"); an unticked one posts nothing.
  out.consent = p.consent === 'yes' || p.consent === 'on'
  // The ITAD pickup form (type=quote) asks for first and last name but posts
  // one `name`, and calls "How did you hear about us?" `heard`.
  if (p.type === 'quote') {
    out.name = [p.firstName, p.lastName].filter((v) => typeof v === 'string' && v.trim()).join(' ')
    delete out.firstName
    delete out.lastName
    if (typeof p.heard === 'string') out.referral = p.heard
  }
  if (typeof out.sourcePage !== 'string' && from) out.sourcePage = from
  return out
}

export async function POST(req: Request): Promise<Response> {
  const body = await readBody(req)
  if (!body) return NextResponse.json({ error: 'Could not read that.' }, { status: 400 })
  const payload: Payload = body.isForm ? fromForm(body.payload as Payload, body.from) : (body.payload as Payload)

  /* Honeypot. A real person never fills a field they cannot see; most bots
     fill every input they find. Answer 200 so the bot believes it worked and
     does not come back to try a different shape. */
  if (typeof payload.website === 'string' && payload.website.trim() !== '') {
    return body.isForm ? formDone() : NextResponse.json({ ok: true })
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
  if (ip && tooMany(ip)) {
    return fail(body, 'That is a lot of messages. Give it a few minutes, or call us.', 429)
  }

  // Lowercased on save (the spec's rule; harmless for every other form).
  const email = clean(payload.email, LIMITS.email ?? 200)?.toLowerCase() ?? null
  // Deliberately loose. Anything stricter rejects addresses that are perfectly
  // valid, and the cost of a bad address here is one unanswerable enquiry.
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail(body, 'Please check the email address.', 400, { field: 'email' })
  }

  const spec = typeof payload.firstName === 'string' || typeof payload.lastName === 'string'
    ? validateSpecForm(payload, await contactCopy())
    : null
  if (spec && !spec.ok) {
    return fail(body, spec.error, 400, { field: spec.field })
  }

  const type: LeadType = TYPES.includes(payload.type as LeadType)
    ? (payload.type as LeadType)
    : 'contact'

  const name = spec?.ok ? spec.name : clean(payload.name, LIMITS.name ?? 120)
  const phone = spec?.ok ? spec.phone : clean(payload.phone, LIMITS.phone ?? 40)
  const company = clean(payload.company, LIMITS.company ?? 160)
  // Every form, the ITAD pickup form (no firstName, so no spec check) included:
  // a filled-in Company Name must be a real one (29 Oct 2026).
  if (company && isPlaceholderCompany(company)) {
    return fail(body, COMPANY_INVALID_MESSAGE, 400, { field: 'company' })
  }
  const message = spec?.ok ? spec.message : clean(payload.message, LIMITS.message ?? 5000)
  const sourcePage = clean(payload.sourcePage, 300)

  /* Everything the leads table has no column for. The schema comment on
     `details` asks for exactly this rather than twenty sparse columns. */
  const details: Record<string, string> = spec?.ok ? { ...spec.details } : {}
  if (!spec) {
    // `referral` is the ITAD pickup form's "How did you hear about us?"
    // (PickupForm, 23 Sep 2026).
    for (const key of ['address', 'city', 'state', 'zip', 'item', 'audience', 'referral']) {
      const v = clean(payload[key], LIMITS[key] ?? 120)
      if (v) details[key] = v
    }
  }

  /* Which form it came from (29 Sep 2026): Contact Us, Get a Quote or
     Schedule a Pickup (src/lib/lead-forms.ts). Pickup is business only, so a
     pickup enquiry is Commercial whatever was posted. */
  if (isLeadFormKey(payload.form)) {
    details.form = payload.form
    if (payload.form === 'pickup') details.audience = 'Commercial'
  }

  /* State routing (management, 18 Nov 2026; src/lib/lead-routing.ts): MN, WI
     and IL to Christine, every other state to Jason and Umer. Tests,
     residential and spam are left unrouted. Decided before the insert so the
     enquiry is saved with it (details.routedTo / details.routing). Never
     costs the enquiry. */
  let route: ReturnType<typeof routeLead> | null = null
  try {
    route = routeLead({ name, email, company, message, details, ip, sourcePage, hasServiceList: Boolean(spec?.ok) })
    Object.assign(details, routeDetails(route))
  } catch (err) {
    console.error('[leads] routing failed, sent the usual way:', (err as Error).message)
  }

  let id: number | null = null
  try {
    const row = await one<{ id: number }>(
      `INSERT INTO leads (type, name, email, phone, company, message, details, source_page, ip)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9) RETURNING id`,
      [type, name, email, phone, company, message, JSON.stringify(details), sourcePage, ip],
    )
    id = row?.id ?? null
  } catch (err) {
    console.error('[leads] insert failed:', (err as Error).message)
    return fail(body, 'We could not save that just now. Please call us instead.', 500)
  }

  /* Visitor identification (db/018, 29 Oct 2026): a browser that had given
     Analytics consent carries rti_vid. The enquiry remembers it, so its earlier
     visits show under it in the admin, and that browser's Visitor lead becomes
     Converted. After the response, never in the way: routing, the email and
     the Enquiries list are exactly as before. */
  const visitorId = visitorIdFrom(req.headers.get('cookie'))
  if (id && visitorId) {
    const leadId = id
    after(() => convertVisitor(visitorId, leadId))
  }

  // ---------------------------------------------------------- attribution --
  /*
   * How this person found us, from the rti_attr cookie the tracking bootstrap
   * wrote when they arrived (src/lib/tracking.ts) — possibly days ago, on
   * another page. The browser sends it with this request, so it works for a
   * script-less form post too. Plus the page the form was sent from and the
   * browser. Its own table (lead_attribution, db/006); a failure here is
   * logged and never costs the lead.
   *
   * 4 Nov 2026 (management: "store the gclid/UTM in the form"): the form
   * carries the visit's record too, as `attribution` in the JSON body, or as
   * hidden fields (gclid, utm_source …) when posted before hydration
   * (src/components/client/AttributionFields.tsx). The form's wins when it has
   * a campaign, else the cookie's (pickAttribution, src/lib/attribution.ts).
   */
  const fromBody = cleanAttribution(
    payload.attribution && typeof payload.attribution === 'object' ? payload.attribution : payload,
  )
  const attr = pickAttribution(readAttribution(req.headers.get('cookie')), fromBody)
  const submitPage = clean(payload.submitPage, 500) ?? (body.from ? body.from : sourcePage)
  if (id) {
    try {
      const cols = [...ATTRIBUTION_KEYS, 'landing_page', 'referrer'] as const
      await one(
        `INSERT INTO lead_attribution (lead_id, ${cols.join(', ')}, submit_page, user_agent, captured_at)
         VALUES ($1, ${cols.map((_, i) => `$${i + 2}`).join(', ')}, $${cols.length + 2}, $${cols.length + 3}, $${cols.length + 4})
         ON CONFLICT (lead_id) DO NOTHING RETURNING lead_id`,
        [id, ...cols.map((k) => attr?.[k] ?? null), submitPage,
          clean(req.headers.get('user-agent'), 500),
          attr?.captured_at && !Number.isNaN(Date.parse(attr.captured_at)) ? attr.captured_at : null],
      )
    } catch (err) {
      console.error('[leads] attribution not saved:', (err as Error).message)
    }
  }

  // ------------------------------------------------------------- location --
  /*
   * Where the enquiry is from (db/007, src/lib/lead-location.ts): the ZIP's
   * point and county, the nearest facility and whether it is inside the 100
   * mile pickup area, and where the connection came from. After the answer
   * has gone back, so the visitor never waits on it; it never throws, and
   * Admin -> Enquiries fills in any row it missed.
   */
  if (id) {
    const leadId = id
    after(() => locateLead(leadId))
  }

  // --------------------------------------------------------------- notify --
  // Business enquiries to Christine, Usman in CC (6 Oct 2026); see notifyRecipients.
  // A routed enquiry (18 Nov 2026) goes to the people it was routed to
  // instead, the CC kept; see routeRecipients in src/lib/lead-route-apply.ts.
  const usual = notifyRecipients({
    form: leadFormKey({ type, details, source_page: sourcePage }),
    audience: details.audience,
  })
  const routed = route ? routeRecipients(route, usual.cc, usual.to) : null
  const to = routed?.to ?? usual.to
  const cc = routed ? routed.cc : usual.cc
  let notified = false
  let notifyFail: string | undefined
  if (to && mailConfigured()) {
    // The table layout Asim sent on 24 Sep 2026 — see src/lib/lead-email.ts.
    // `attribution` adds the Source section: the ad click (22 Oct 2026, Usman).
    const mail = leadNotification({ type, name, email, phone, company, message, details, sourcePage, submitPage, id, attribution: attr },
      undefined, routed ? { routedLine: routed.line } : undefined)
    const result = await sendMail({
      to,
      ...(cc ? { cc } : {}),
      subject: `${routed?.subjectPrefix ?? ''}${mail.subject}`,
      text: mail.text,
      html: mail.html,
      // Replying to the notification replies to the person who wrote in.
      replyTo: email,
    })
    notified = result.sent
    notifyFail = result.reason
  } else if (!to) {
    console.warn('[leads] saved, but LEAD_NOTIFY_TO is not set, nobody was emailed.')
  } else {
    console.warn('[leads] saved, but SMTP is not configured, nobody was emailed.')
  }

  // Assignment and the Activity lines for the routing, after the answer.
  if (id && route) {
    const leadId = id
    const decided = route
    const mailed = { sent: notified, to, reason: notifyFail ?? (mailConfigured() ? undefined : 'email is not set up on this server') }
    after(() => recordRoute(leadId, decided, mailed))
  }

  // ------------------------------------------------------ residential reply --
  /*
   * A household asking for a pickup gets the drop off locations by email
   * straight away (Asim, 23 Sep 2026; copy in src/data/emails.ts). Pickup is
   * for business customers only.
   *
   * ONCE A DAY PER ADDRESS. An auto reply goes to whatever address was typed
   * in, so without a limit this form is a way to make the company's mail
   * server send the same message to a stranger over and over. The per IP
   * throttle above stops one sender; this stops one recipient being hit from
   * many. A lead that did get it is marked `autoReply` in details, which is
   * also what the admin's Enquiries screen shows.
   *
   * Never throws and never changes the visitor's answer: the enquiry is saved
   * and they see a thank you either way.
   */
  if (id && details.audience === 'Residential' && mailConfigured()) {
    try {
      const recent = await one<{ n: number }>(
        `SELECT count(*)::int AS n FROM leads
          WHERE lower(email) = lower($1) AND details ? 'autoReply' AND lead_type = 'form'
            AND created_at > now() - interval '24 hours'`, [email])
      if ((recent?.n ?? 0) === 0) {
        const first = details.firstName || name?.split(/\s+/)[0] || null
        // The reply as published in Admin -> Pages (the code's copy when
        // nothing is), never a draft.
        const { RESIDENTIAL_REPLY: copy } = await publishedContent('emails')
        const reply = await sendMail({
          to: email,
          subject: copy.subject,
          text: residentialReplyText(first, copy),
          html: residentialReplyHtml(first, copy),
          from: process.env.CUSTOMER_MAIL_FROM || undefined,
          replyTo: notifyAddress() ?? undefined,
        })
        if (reply.sent) {
          await one(`UPDATE leads SET details = details || jsonb_build_object('autoReply', $2::text)
                      WHERE id = $1 RETURNING id`, [id, new Date().toISOString()])
        }
      }
    } catch (err) {
      console.error('[leads] residential reply failed:', (err as Error).message)
    }
  }

  // `notified` is for the server log and for QA on staging. The visitor is told
  // their message arrived, which it did — whether an inbox pinged is our
  // problem, not theirs.
  return body.isForm ? formDone() : NextResponse.json({ ok: true, notified })
}
