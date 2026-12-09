'use client'

import { useState } from 'react'
import { BarForm } from '@/components/client/BarForm'
import type { BlogNewsletterText } from '@/data/blog'
import { path } from '@/lib/urls'
import { inline, plain } from '@/components/ui/Inline'

/**
 * Blog newsletter sign-up — Figma 6385:1337, the shared BarForm at 560 wide.
 *
 * Named Blog- because the footer has its own, different newsletter input
 * (6382:5677, a 329x46 field with a square submit) in NewsletterForm.tsx.
 *
 * Posts to /api/subscribe as `blog_inline`, which is how the two sign-up points
 * are told apart in the admin's Subscribers screen. Wired 22 Sep 2026 with the
 * footer one; see the note at the top of that route for why the row lands as
 * 'pending' rather than 'confirmed'.
 *
 * No honeypot here. BarForm is a single-field bar shared with the locations
 * finder and has nowhere to hide one, so this endpoint's per-IP throttle is the
 * only brake. If sign-up spam ever becomes real, the field belongs in BarForm.
 */
/** `text` is NEWSLETTER from src/data/blog.ts, read by the server parent
 *  (BlogNewsletter) through Admin -> Pages. */
export function BlogNewsletterForm({ text: NEWSLETTER }: { text: BlogNewsletterText }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (state === 'sent') {
    return (
      <p role="status" className="font-roboto text-[15px] leading-[24px] text-brand">
        {inline(NEWSLETTER.sent)}
      </p>
    )
  }

  return (
    /* `items-center` is load-bearing — Asim, 23 Sep 2026, a Firefox
       screenshot of /blog/ with the bar pinned to the left edge and its field
       cut off. Not a Firefox bug: this wrapper went in on 22 Sep to hold the
       error line under the bar, and a column flexbox left at its default puts
       a fixed-width child (the bar is 560 at lg) at the START of the row, so
       it sat at x0 of the 1920 board — under the 130px the canvas crops — in
       every browser. Centring it here puts it back where the section's own
       `items-center` had it. Below lg the bar is full width either way. */
    <div className="flex w-full flex-col items-center gap-[8px]">
      <BarForm
        width={560}
        glyph="mail"
        iconSize={18}
        textSize={14.5}
        label={NEWSLETTER.label}
        placeholder={plain(NEWSLETTER.placeholder)}
        button={NEWSLETTER.button}
        type="email"
        name="blog-newsletter-email"
        post={path('/api/subscribe/')}
        hidden={{ source: 'blog_inline' }}
        onSubmit={(email, form) => {
          if (state === 'sending') return
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setError(NEWSLETTER.errors.invalid)
            setState('error')
            return
          }
          setState('sending')
          setError(null)
          void fetch(path('/api/subscribe/'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ email, source: 'blog_inline', sourcePage: location.pathname }),
          })
            .then(async (res) => {
              const body = (await res.json().catch(() => ({}))) as { error?: string }
              if (!res.ok) {
                setError(body.error ?? NEWSLETTER.errors.generic)
                setState('error')
                return
              }
              form.reset()
              setState('sent')
            })
            .catch(() => {
              setError(NEWSLETTER.errors.network)
              setState('error')
            })
        }}
      />
      {error && (
        <p role="alert" className="text-center font-roboto text-[13px] leading-[19px] text-[#b42318]">{inline(error)}</p>
      )}
    </div>
  )
}
