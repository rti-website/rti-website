/**
 * Is this the admin? For the browser-side bits that must stay off it (the
 * chat bubble, the visitor tracker, the preview bar, the quote popup).
 *
 * The admin no longer opens only at /admin/: in production it is at a secret
 * address (src/lib/admin-path.ts) the browser code does not know. The admin
 * page draws <div class="rti-admin">, so that is what is checked; /admin
 * still counts, for a laptop without ADMIN_PATH.
 */
export function onAdminScreen(pathname?: string | null): boolean {
  if ((pathname ?? (typeof location !== 'undefined' ? location.pathname : '')).startsWith('/admin')) return true
  return typeof document !== 'undefined' && !!document.querySelector('.rti-admin')
}
