'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { onAdminScreen } from '@/lib/admin-screen'

/**
 * Tawk.to live chat — the widget the WordPress site had, restored on
 * management's request on 24 Sep 2026 with their embed IDs (TAWK in
 * src/lib/site.ts).
 *
 * WHEN IT LOADS (11 Dec 2026, PageSpeed). The chat is a few hundred KB of
 * third party script. It used to load right after the page (next/script
 * lazyOnload), which still kept a phone busy while PageSpeed measures. It now
 * loads together with the Google tags: on the visitor's first tap, scroll or
 * key press, or five seconds after the page has loaded (window.__rtiLater,
 * set up by the tracking bootstrap in src/lib/tracking.ts). The bubble shows
 * a moment later; nothing else changes.
 *
 * Not on /admin: the team's own admin screens are not a place to offer
 * visitors a chat. Client only because it needs the current path.
 */
type W = Window & { Tawk_API?: Record<string, unknown>; Tawk_LoadStart?: Date; __rtiLater?: (f: () => void) => void; __rtiTawk?: boolean }

export function TawkChat({ propertyId, widgetId }: { propertyId: string; widgetId: string }) {
  const path = usePathname()
  const off = !propertyId || !widgetId || onAdminScreen(path)
  useEffect(() => {
    if (off) return
    const w = window as W
    const load = () => {
      if (w.__rtiTawk) return
      w.__rtiTawk = true
      w.Tawk_API = w.Tawk_API || {}
      w.Tawk_LoadStart = new Date()
      const s = document.createElement('script')
      s.async = true
      s.src = `https://embed.tawk.to/${encodeURIComponent(propertyId)}/${encodeURIComponent(widgetId)}`
      s.charset = 'UTF-8'
      s.setAttribute('crossorigin', '*')
      document.body.appendChild(s)
    }
    if (typeof w.__rtiLater === 'function') w.__rtiLater(load)
    else {
      const t = window.setTimeout(load, 5000)
      return () => window.clearTimeout(t)
    }
  }, [off, propertyId, widgetId])
  return null
}
