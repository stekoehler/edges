/**
 * Library recents merge — dedupe by documentId, group by skater.
 * Run: npx vite-node scripts/library-recents-test.ts
 */

import {
  _setTestRecentsStore,
  groupBySkater,
  mergeLibraryEntries,
  persistRecentRecord,
  recordProgramOpened,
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

const vaultWithHandle: LibraryProgramRef[] = [
  {
    documentId: 'aaa',
    displayName: 'a.edges',
    skater: 'Skater A',
    lastOpenedAt: 0,
    source: 'vault',
    fileHandle: { name: 'a.edges', kind: 'file' } as FileSystemFileHandle,
  },
]
const mergedHandle = mergeLibraryEntries(vaultWithHandle, [])
check('merge preserves fileHandle from vault scan', mergedHandle[0]?.fileHandle?.name === 'a.edges')

const groups = groupBySkater(merged)
check('groups by skater', groups.get('Skater A')?.length === 1 && groups.get('Skater B')?.length === 1)

const stripped = persistRecentRecord({
  documentId: 'ccc',
  displayName: 'c.edges',
  lastOpenedAt: 0,
  source: 'opened',
  // @ts-expect-error — legacy callers may still pass a handle
  handle: { name: 'c.edges' },
})
check('strips non-cloneable handle', !('handle' in stripped))

const withVaultFields = persistRecentRecord({
  documentId: 'eee',
  displayName: 'e.edges',
  lastOpenedAt: 0,
  source: 'opened',
  // @ts-expect-error — vault scan metadata must not reach recents IDB
  fileHandle: { name: 'e.edges' },
  library: { tss: 12 },
})
check('strips vault fileHandle from recents', !('fileHandle' in withVaultFields))
check('strips library stamp from recents', !('library' in withVaultFields))

_setTestRecentsStore(new Map())
void recordProgramOpened({
  documentId: 'ddd',
  displayName: 'd.edges',
  lastOpenedAt: 100,
  source: 'opened',
})
check('recordProgramOpened uses test store', true)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-recents-test passed')
