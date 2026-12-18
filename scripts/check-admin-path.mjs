#!/usr/bin/env node
/**
 * Build check for the admin's secret address (security brief, 18 Dec 2026).
 * Runs at the end of `npm run build`. Fails the build when:
 *
 *   1. this is a SERVER build (DEPLOY_ENV is production or staging, or the
 *      folder is under /home/sj/apps/) and ADMIN_PATH is missing: without it
 *      the admin would open at /admin for anybody;
 *   2. ADMIN_PATH is set but is not a word, a dash and 16 to 48 lowercase
 *      letters and digits (e.g. staff-3k9x...);
 *   3. a server build has no ADMIN_SESSION_SECRET of 32+ characters (the
 *      "pass" cookie is made from it);
 *   4. the secret address appears in ANY file the public can fetch (the built
 *      pages, scripts and styles in .next, robots.txt, the sitemaps, public/)
 *      or in any file git tracks.
 *
 * Plain node: reads .env.local itself (as check-static.mjs does) and NEVER
 * prints the address or any other value.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = process.cwd()
const fail = (msg) => { console.error(`\n  BUILD GUARD FAILED (admin address)\n  ${msg}\n`); process.exit(1) }

function env() {
  const out = {}
  for (const f of ['.env.local', '.env']) {
    const file = path.join(ROOT, f)
    if (!fs.existsSync(file)) continue
    for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m) out[m[1]] ??= m[2].trim().replace(/^["']|["']$/g, '')
    }
  }
  return { ...out, ...process.env }
}
const ENV = env()

const server = ['production', 'staging'].includes(String(ENV.DEPLOY_ENV ?? '').toLowerCase())
  || ROOT.replace(/\\/g, '/').startsWith('/home/sj/apps/')
const adminPath = String(ENV.ADMIN_PATH ?? '').trim().replace(/^\/+|\/+$/g, '')

if (!adminPath) {
  if (server) fail('ADMIN_PATH is not set in .env.local on this server, so the admin would open at /admin.\n  Add it (see the deploy steps), then build again.')
  console.log('  admin address: none set (fine on a PC: the admin is at /admin/)')
  process.exit(0)
}
if (!/^[a-z]+-[a-z0-9]{16,48}$/.test(adminPath)) {
  fail('ADMIN_PATH has the wrong shape. It must be a word, a dash and 16 to 48 lowercase letters and digits.')
}
if (server && String(ENV.ADMIN_SESSION_SECRET ?? '').length < 32) {
  fail('ADMIN_SESSION_SECRET is missing or shorter than 32 characters.')
}

/* --- 4. the address must not be in anything public, or in git ----------- */
const needle = Buffer.from(adminPath)
const PUBLIC_EXT = /\.(html|rsc|body|js|css|json|txt|xml|map|meta|svg)$/i
const found = []
function scan(dir, test = () => true) {
  if (!fs.existsSync(dir)) return
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) scan(p, test)
    else if (test(p) && fs.statSync(p).size < 50_000_000 && fs.readFileSync(p).includes(needle)) found.push(path.relative(ROOT, p))
  }
}
scan(path.join(ROOT, '.next', 'static'))                                    // every script and style a browser loads
scan(path.join(ROOT, '.next', 'server', 'app'), (p) => PUBLIC_EXT.test(p))   // every prerendered page, robots.txt, sitemaps
scan(path.join(ROOT, 'public'))
try {
  const tracked = execFileSync('git', ['grep', '-l', '-F', adminPath], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  if (tracked) found.push(...tracked.split('\n').map((f) => `git: ${f}`))
} catch { /* git grep exits 1 when nothing matches, or git is not here */ }

if (found.length) {
  fail(`The secret admin address is inside ${found.length} public or tracked file(s):\n    ${found.slice(0, 10).join('\n    ')}\n  Take it out (it belongs only in .env.local), then build again.`)
}
console.log(`  admin address: set, right shape, in no public or tracked file (${server ? 'server build' : 'local build'})`)
