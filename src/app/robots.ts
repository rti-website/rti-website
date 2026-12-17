import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/site'
import { absolute } from '@/lib/urls'

export default function robots(): MetadataRoute.Robots {
  // Staging blocks everything. Production allows everything, including the AI
  // crawlers — they read raw HTML and this site is fully prerendered, so there
  // is nothing to gain by blocking them and visibility to lose.
  if (SITE.noindex) {
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }
  return {
    rules: [{
      userAgent: '*',
      allow: '/',
      // The API is not for crawlers. The admin is NOT named here (17 Dec 2026):
      // it lives at a secret address (ADMIN_PATH), and listing it in a public
      // file would tell everyone where to look.
      disallow: ['/api/'],
    }],
    // The location pages have their own file (SEO brief, 24 Sep 2026).
    sitemap: [absolute('/sitemap.xml'), absolute('/sitemap-locations.xml')],
    host: SITE.origin,
  }
}
