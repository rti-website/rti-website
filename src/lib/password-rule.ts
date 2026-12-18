/**
 * THE password rule for the admin (security brief, 18 Dec 2026). One file,
 * used by the server (every place a password is set or checked at sign-in),
 * by the admin screens (the live checklist) and by the server commands
 * (scripts/admin-password.mjs imports this .ts file directly).
 *
 * Plain TypeScript with no imports and no runtime-only syntax, so Node can
 * run it straight from the scripts, and safe in the browser.
 *
 *   at least 10 characters · a letter · a number · a symbol · no spaces ·
 *   not the person's name, username or email · no common words
 */
export const MIN_LENGTH = 10

/** Words that make a password guessable, whatever else is around them. */
export const COMMON_WORDS = [
  'password', 'passw0rd', 'admin', '123456', 'qwerty', 'letmein', 'welcome', 'abc123', '111111',
  'recycle', 'recycling', 'technologies', 'rti', 'publisher',
]

export type PersonHint = { name?: string | null; login?: string | null; email?: string | null }

export type RuleCheck = { id: string; label: string; ok: boolean }

/** Parts of a name, username or email worth refusing (3+ letters each). */
function personParts(who: PersonHint): string[] {
  const raw = [who.name ?? '', who.login ?? '', who.email ?? '']
    .flatMap((s) => s.toLowerCase().split(/[@\s._+-]+/))
    .map((s) => s.trim())
    .filter((s) => s.length >= 3)
  // "recycletechnologies.com" and "com" style domain parts are not personal.
  return [...new Set(raw)].filter((s) => !['com', 'net', 'org', 'www', 'gmail', 'outlook', 'hotmail', 'yahoo'].includes(s))
}

/** Every rule, each ticked or not: what the checklist on screen shows. */
export function checkPassword(password: string, who: PersonHint = {}): RuleCheck[] {
  const p = password ?? ''
  const lower = p.toLowerCase()
  const parts = personParts(who)
  /* "rti" is a common word only as a whole token ("Rti2026!"), not inside a
     longer word ("dirtiest"), so it is checked on letter runs. */
  const runs = lower.split(/[^a-z]+/).filter(Boolean)
  const common = COMMON_WORDS.some((w) => (w === 'rti' ? runs.includes('rti') : lower.includes(w)))
  return [
    { id: 'length', label: `At least ${MIN_LENGTH} characters`, ok: p.length >= MIN_LENGTH },
    { id: 'letter', label: 'A letter', ok: /[a-z]/i.test(p) },
    { id: 'number', label: 'A number', ok: /[0-9]/.test(p) },
    { id: 'symbol', label: 'A symbol, like ! # % & * ?', ok: /[^a-z0-9\s]/i.test(p) },
    { id: 'space', label: 'No spaces', ok: p.length > 0 && !/\s/.test(p) },
    { id: 'person', label: 'Not your name, username or email', ok: p.length > 0 && !parts.some((x) => lower.includes(x)) },
    { id: 'common', label: 'No common words (password, admin, 123456, qwerty, the site name)', ok: p.length > 0 && !common },
  ]
}

/** The first rule a password breaks, in words, or null when it passes. */
export function passwordProblem(password: string, who: PersonHint = {}): string | null {
  const bad = checkPassword(password, who).find((r) => !r.ok)
  if (!bad) return null
  const why: Record<string, string> = {
    length: `The password needs at least ${MIN_LENGTH} characters.`,
    letter: 'The password needs a letter.',
    number: 'The password needs a number.',
    symbol: 'The password needs a symbol, like ! # % & * ?',
    space: 'The password cannot have spaces.',
    person: 'The password cannot contain the person\u2019s name, username or email.',
    common: 'The password cannot contain common words like password, admin, 123456, qwerty or the site name.',
  }
  return why[bad.id] ?? 'That password is not strong enough.'
}

/**
 * A strong password for the "Make one" button and the server commands: 16
 * characters from letters, numbers and symbols that are easy to type and to
 * paste (no quotes, backslash, backtick or space). Uses crypto.getRandomValues,
 * which exists in the browser and in Node.
 */
export function makePassword(length = 16): string {
  const lower = 'abcdefghijkmnopqrstuvwxyz'
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const symbols = '!#%&*+-=?@^_~'
  const all = lower + upper + digits + symbols
  const pick = (set: string) => {
    const buf = new Uint32Array(1)
    // Rejection sampling: no bias towards the start of the set.
    const limit = Math.floor(0x1_0000_0000 / set.length) * set.length
    for (;;) {
      crypto.getRandomValues(buf)
      if (buf[0]! < limit) return set[buf[0]! % set.length]!
    }
  }
  for (;;) {
    const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)]
    while (chars.length < length) chars.push(pick(all))
    for (let i = chars.length - 1; i > 0; i--) {
      const buf = new Uint32Array(1); crypto.getRandomValues(buf)
      const j = buf[0]! % (i + 1)
      ;[chars[i], chars[j]] = [chars[j]!, chars[i]!]
    }
    const out = chars.join('')
    if (!passwordProblem(out)) return out
  }
}
