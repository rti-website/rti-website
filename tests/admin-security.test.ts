// node --test: the admin password rule and the role table (security brief, 18 Dec 2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPassword, makePassword, passwordProblem } from '../src/lib/password-rule.ts'
import { allowed } from '../src/lib/permissions.ts'

const who = { name: 'Asim Khan', login: 'asim@recycletechnologies.com', email: 'asim@recycletechnologies.com' }

test('the password rule', () => {
  assert.equal(passwordProblem('Short1!'), 'The password needs at least 10 characters.')
  assert.match(passwordProblem('abcdefghijk1')!, /symbol/)
  assert.match(passwordProblem('abcdefghij!!')!, /number/)
  assert.match(passwordProblem('1234567890!!')!, /letter/)
  assert.match(passwordProblem('Blue sky 42!x')!, /spaces/)
  assert.match(passwordProblem('Asim-2026-blue!', who)!, /name/)
  assert.match(passwordProblem('MyPassword42!')!, /common/)
  assert.match(passwordProblem('Recycle#2026x')!, /common/)
  assert.match(passwordProblem('rti-2026-blue#')!, /common/)
  assert.equal(passwordProblem('dirtiest-blue-42!'), null, '"rti" only as a whole word')
  assert.equal(passwordProblem('Tq7!mango-River', who), null)
  assert.equal(checkPassword('', who).filter((r) => r.ok).length, 0, 'an empty box ticks nothing')
})

test('Make one always passes the rule', () => {
  for (let i = 0; i < 200; i++) {
    const p = makePassword(16)
    assert.equal(p.length, 16)
    assert.equal(passwordProblem(p, who), null, p)
    assert.doesNotMatch(p, /["'`\\\s]/)
  }
})

/* The role x request table from the brief, checked against the one table
   the server uses (src/lib/permissions.ts). */
const R = {
  posts: '/api/admin/posts/', post: '/api/admin/posts/12/', publish: '/api/admin/posts/12/publish/',
  pages: '/api/admin/pages/doc/', media: '/api/admin/media/', seo: '/api/admin/seo/12/',
  leads: '/api/admin/leads/', subs: '/api/admin/subscribers/', users: '/api/admin/users/',
  settings: '/api/admin/settings/', tracking: '/api/admin/tracking/', activity: '/api/admin/activity/',
  account: '/api/admin/account/password/', nothere: '/api/admin/made-up/',
}
const cases: [string, keyof typeof R, string, boolean][] = [
  ['administrator', 'users', 'POST', true], ['administrator', 'activity', 'GET', true], ['administrator', 'publish', 'POST', true],
  ['team_lead', 'publish', 'POST', true], ['team_lead', 'leads', 'PATCH', true], ['team_lead', 'users', 'GET', false],
  ['team_lead', 'subs', 'GET', false], ['team_lead', 'settings', 'PUT', false], ['team_lead', 'tracking', 'PUT', false], ['team_lead', 'activity', 'GET', false],
  ['editor', 'publish', 'POST', true], ['editor', 'seo', 'PUT', true], ['editor', 'leads', 'PATCH', true], ['editor', 'media', 'DELETE', true],
  ['editor', 'users', 'GET', false], ['editor', 'subs', 'GET', false], ['editor', 'activity', 'GET', false],
  ['author', 'post', 'PATCH', true], ['author', 'pages', 'PUT', true], ['author', 'media', 'POST', true], ['author', 'seo', 'PUT', true],
  ['author', 'publish', 'POST', false], ['author', 'leads', 'GET', false], ['author', 'users', 'GET', false], ['author', 'settings', 'PUT', false],
  ['agent', 'leads', 'PATCH', true], ['agent', 'posts', 'GET', false], ['agent', 'pages', 'GET', false],
  ['ads', 'subs', 'GET', true], ['ads', 'tracking', 'PUT', true], ['ads', 'posts', 'GET', true], ['ads', 'post', 'PATCH', false], ['ads', 'users', 'GET', false],
  ['author', 'account', 'POST', true], ['agent', 'account', 'POST', true],
  ['administrator', 'nothere', 'GET', false],
]
test('role x request', () => {
  for (const [role, path, method, ok] of cases) {
    assert.equal(allowed(role as never, method, R[path]), ok, `${role} ${method} ${R[path]}`)
  }
})
