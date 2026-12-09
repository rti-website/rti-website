// node --test: links and bold in page copy (Admin -> Pages, 9 Dec 2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hasMarks, linkMark, linksIn, plain, segments, target } from '../src/lib/inline-marks.ts'

test('a line without marks is one text segment', () => {
  assert.equal(hasMarks('Recycle (safely) today [2026]'), false)
  assert.deepEqual(segments('Plain words'), [{ kind: 'text', text: 'Plain words' }])
})

test('links and bold are read, with positions', () => {
  const s = 'See our [battery recycling](/battery-recycling/) and **R2v3** sites.'
  const segs = segments(s)
  assert.deepEqual(segs.map((x) => x.kind), ['text', 'link', 'text', 'bold', 'text'])
  const [l] = linksIn(s)
  assert.equal(l!.text, 'battery recycling')
  assert.deepEqual(l!.to, { kind: 'page', href: '/battery-recycling/' })
  assert.equal(s.slice(l!.start, l!.end), '[battery recycling](/battery-recycling/)')
  assert.equal(plain(s), 'See our battery recycling and R2v3 sites.')
})

test('targets: own site becomes a path with a trailing slash; others open away', () => {
  assert.deepEqual(target('/services'), { kind: 'page', href: '/services/' })
  assert.deepEqual(target('/contact-us#contact-form'), { kind: 'page', href: '/contact-us/#contact-form' })
  assert.deepEqual(target('https://www.recycletechnologies.com/faqs/'), { kind: 'page', href: '/faqs/' })
  assert.deepEqual(target('https://recycletechnologies.com'), { kind: 'page', href: '/' })
  assert.deepEqual(target('/wp-content/uploads/a.pdf'), { kind: 'page', href: '/wp-content/uploads/a.pdf' })
  assert.deepEqual(target('https://epa.gov/x'), { kind: 'away', href: 'https://epa.gov/x' })
  assert.deepEqual(target('tel:+18009695166'), { kind: 'here', href: 'tel:+18009695166' })
  assert.deepEqual(target('javascript:alert(1)'), { kind: 'bad' })
  assert.deepEqual(target('//evil.example/'), { kind: 'bad' })
})

test('linkMark keeps the words readable as one link', () => {
  assert.equal(linkMark('our [new] page', ' /a/ '), '[our (new) page](/a/)')
  assert.equal(linksIn(linkMark('our [new] page', '/a/')).length, 1)
})
