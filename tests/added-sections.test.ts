// node --test: sections a writer adds to a page (Admin -> Pages, 16 Dec 2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyPatch, diffPatch, SECTION_TEMPLATE } from '../src/lib/content-patch.ts'

const empty = { SECTIONS: [] as unknown[] }

test('a list of added sections is saved whole and read back in shape', () => {
  const edited = { SECTIONS: [
    { ...SECTION_TEMPLATE, id: 'a', at: 'm3', kind: 'imageText', heading: 'Why us', body: 'One\n\nTwo', image: '/uploads/x.jpg', side: 'left' },
    { id: 'b', at: 'm$', kind: 'text', heading: 'End', evil: { nested: { deep: 1 } }, extra: 42 },
  ] }
  const patch = diffPatch(empty, edited)
  assert.deepEqual(Object.keys(patch), ['SECTIONS'])
  const out = applyPatch(empty, patch) as { SECTIONS: Record<string, unknown>[] }
  assert.equal(out.SECTIONS.length, 2)
  assert.equal(out.SECTIONS[0]!.at, 'm3')
  assert.equal(out.SECTIONS[0]!.kind, 'imageText')
  // Missing fields come back empty, numbers and nested objects are dropped.
  assert.equal(out.SECTIONS[1]!.body, '')
  assert.equal(out.SECTIONS[1]!.tone, 'white')
  assert.equal('extra' in out.SECTIONS[1]!, false)
  assert.equal(typeof out.SECTIONS[1]!.evil, 'undefined')
})

test('moving a section (only its hidden `at` changes) is still saved', () => {
  const one = { SECTIONS: [{ ...SECTION_TEMPLATE, id: 'a', at: 'm1', heading: 'H' }] }
  const base = applyPatch(empty, diffPatch(empty, one))
  const moved = { SECTIONS: [{ ...SECTION_TEMPLATE, id: 'a', at: 'm5', heading: 'H' }] }
  const out = applyPatch(empty, diffPatch(base, moved)) as { SECTIONS: { at: string }[] }
  assert.equal(out.SECTIONS[0]!.at, 'm5')
})

test('no sections, no patch', () => {
  assert.deepEqual(diffPatch(empty, { SECTIONS: [] }), {})
})
