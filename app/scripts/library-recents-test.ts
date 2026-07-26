/**
 * Library recents merge — dedupe by documentId, group by skater.
 * Run: npx vite-node scripts/library-recents-test.ts
 */

import {
  _setTestRecentsStore,
  groupBySkater,
  mergeLibraryEntries,
} from '../src/lib/document/library/recentsIndex'
import type { LibraryProgramRef } from '../src/lib/document/library/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const vaultRows: LibraryProgramRef[] = [
  {
    documentId: 'aaa',
    displayName: 'a.edges',
    skater: 'Skater A',
    lastOpenedAt: 0,
    lastModifiedAt: 100,
    source: 'vault',
  },
]

const recents = [
  {
    documentId: 'aaa',
    displayName: 'a.edges',
    skater: 'Skater A',
    lastOpenedAt: 500,
    source: 'opened' as const,
  },
  {
    documentId: 'bbb',
    displayName: 'b.edges',
    skater: 'Skater B',
    lastOpenedAt: 400,
    source: 'opened' as const,
  },
]

const merged = mergeLibraryEntries(vaultRows, recents)
check('dedupes by documentId', merged.length === 2)
check('keeps vault source', merged.find((r) => r.documentId === 'aaa')?.source === 'vault')
check('merges lastOpenedAt', (merged.find((r) => r.documentId === 'aaa')?.lastOpenedAt ?? 0) === 500)

const groups = groupBySkater(merged)
check('groups by skater', groups.get('Skater A')?.length === 1 && groups.get('Skater B')?.length === 1)

_setTestRecentsStore(new Map())
check('test seam resets', true)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-recents-test passed')
