// node --test: every page says which page it is (Admin -> Pages "This page only", 9 Dec 2026).
// A page route without setPagePath() would quietly show the shared copy where
// a writer changed a block for that page alone. See src/lib/page-scope.ts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return name === 'admin' || name === 'api' ? [] : pages(p)
    return name === 'page.tsx' ? [p] : []
  })
}

test('every page route calls setPagePath', () => {
  const missing = pages('src/app').filter((f) => !/\bsetPagePath\(/.test(readFileSync(f, 'utf8')))
  assert.deepEqual(missing, [])
})
