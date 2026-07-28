/**
 * Library list fixture — grouping, durability, stale rows, vault/recents merge.
 * Run: npx vite-node scripts/library-list-fixture-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { libraryDurabilityForRow } from '../src/lib/document/library/libraryDurability'
import { groupBySkater, mergeLibraryEntries } from '../src/lib/document/library/recentsIndex'
import { listVaultDepartedPrograms } from '../src/lib/document/library/libraryList'
import { markStaleLibraryRows } from '../src/lib/document/library/staleRows'
import type { LibraryProgramRef } from '../src/lib/document/library/types'
import { _setTestFileBindings, _resetFileBindingsDbForTests } from '../src/lib/document/storage/fileBindings'
import {
  _setTestFsaaAvailable,
  createInMemoryFileHandle,
  createMissingFileHandle,
} from '../src/lib/document/storage/nativeFile'
import { DEFAULT_PACK_POLICY } from '../src/lib/document/storage/packPolicy'

const catalogPath = resolve(
  import.meta.dirname,
  '../../data/fixtures/library-vault/catalog.json',
)

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf-8')) as {
  entries: Array<{ id: string; pack?: boolean; filename: string | null }>
}

check('catalog has 14 entries', catalog.entries.length === 14)
check(
  'catalog has 13 packable programs',
  catalog.entries.filter((e) => e.pack !== false).length === 13,
)

const vaultRows: LibraryProgramRef[] = [
  {
    documentId: 'a1000001-0001-4001-8001-000000000001',
    displayName: 'alex-r-sp-2627.edges',
    title: 'Alex R. — Short Program 26/27',
    skater: 'Alex R.',
    season: '2026-27',
    lastOpenedAt: 0,
    source: 'vault',
    library: { complianceStatus: 'pass', tss: 58.2 },
  },
  {
    documentId: 'a1000002-0001-4001-8001-000000000001',
    displayName: 'jordan-t-sp-2627.edges',
    title: 'Jordan T. — Short Program 26/27',
    skater: 'Jordan T.',
    season: '2026-27',
    lastOpenedAt: 0,
    source: 'vault',
    library: { complianceStatus: 'pass' },
  },
  {
    documentId: 'a1000003-0001-4001-8001-000000000001',
    displayName: 'sam-l-sp-2627.edges',
    title: 'Sam L. — Short Program 26/27',
    skater: 'Sam L.',
    season: '2026-27',
    lastOpenedAt: 0,
    source: 'vault',
    library: { complianceStatus: 'pass' },
  },
  {
    documentId: 'b2000001-0001-4001-8001-000000000001',
    displayName: 'unassigned-sp.edges',
    title: 'Untitled Draft — No Skater',
    skater: '',
    season: '2026-27',
    lastOpenedAt: 0,
    source: 'vault',
  },
  {
    documentId: 'c3000001-0001-4001-8001-000000000001',
    displayName: 'compliance-deferred.edges',
    skater: 'Jordan T.',
    lastOpenedAt: 0,
    source: 'vault',
    library: { complianceStatus: 'deferred' },
  },
]

const recents = [
  {
    documentId: 'a1000001-0001-4001-8001-000000000001',
    displayName: 'alex-r-sp-2627.edges',
    skater: 'Alex R.',
    lastOpenedAt: 900,
    source: 'opened' as const,
  },
  {
    documentId: 'f6000001-0001-4001-8001-000000000001',
    displayName: 'moved-away.edges',
    skater: 'Alex R.',
    lastOpenedAt: 800,
    source: 'opened' as const,
  },
  {
    documentId: 'e5000001-0001-4001-8001-000000000001',
    displayName: 'recovery-only-manual.edges',
    title: 'Recovery Only — Manual Playbook',
    skater: 'Alex R.',
    lastOpenedAt: 700,
    source: 'recovery' as const,
  },
  {
    documentId: 'g7000001-0001-4001-8001-000000000001',
    displayName: 'never-saved.edges',
    skater: 'Sam L.',
    lastOpenedAt: 600,
    source: 'opened' as const,
  },
]

const merged = mergeLibraryEntries(vaultRows, recents)
check('merge dedupes vault + recents', merged.length === 8)
check(
  'vault row keeps vault source after recent open',
  merged.find((r) => r.documentId === 'a1000001-0001-4001-8001-000000000001')?.source === 'vault',
)
check(
  'vault row merges lastOpenedAt',
  (merged.find((r) => r.documentId === 'a1000001-0001-4001-8001-000000000001')?.lastOpenedAt ?? 0) === 900,
)

const departed = listVaultDepartedPrograms(
  new Set([
    'a1000001-0001-4001-8001-000000000001',
    'f6000001-0001-4001-8001-000000000001',
  ]),
  new Set(vaultRows.map((r) => r.documentId)),
  merged,
)
check('vault departed skips programs still in folder', !departed.includes('a1000001-0001-4001-8001-000000000001'))
check('vault departed includes moved recents-only row', departed.includes('f6000001-0001-4001-8001-000000000001'))
check(
  'vault departed ignores empty previous scan',
  listVaultDepartedPrograms(new Set(), new Set(vaultRows.map((r) => r.documentId)), merged).length === 0,
)

const groups = groupBySkater(merged)
check('groups Alex R. programs', (groups.get('Alex R.')?.length ?? 0) >= 2)
check('groups Jordan T.', (groups.get('Jordan T.')?.length ?? 0) >= 1)
check('groups Sam L.', (groups.get('Sam L.')?.length ?? 0) >= 2)
check('groups Unassigned', (groups.get('')?.length ?? 0) === 1)

_resetFileBindingsDbForTests()
_setTestFsaaAvailable(true)
const bindings = new Map([
  [
    'a1000001-0001-4001-8001-000000000001',
    {
      documentId: 'a1000001-0001-4001-8001-000000000001',
      handle: createInMemoryFileHandle('alex-r-sp-2627.edges'),
      displayName: 'alex-r-sp-2627.edges',
      lastFileSaveAt: 1_000,
      packPolicy: DEFAULT_PACK_POLICY,
      createdAt: 1,
    },
  ],
  [
    'f6000001-0001-4001-8001-000000000001',
    {
      documentId: 'f6000001-0001-4001-8001-000000000001',
      handle: createMissingFileHandle('moved-away.edges'),
      displayName: 'moved-away.edges',
      lastFileSaveAt: 500,
      packPolicy: DEFAULT_PACK_POLICY,
      createdAt: 1,
    },
  ],
])
_setTestFileBindings(bindings)

const vaultIds = new Set(vaultRows.map((r) => r.documentId))
const withStale = await markStaleLibraryRows(merged, vaultIds)
const staleRow = withStale.find((r) => r.documentId === 'f6000001-0001-4001-8001-000000000001')
check('marks recents-only row with missing binding as stale', staleRow?.stale === true)
check(
  'does not mark vault-scanned row stale',
  !withStale.find((r) => r.documentId === 'a1000001-0001-4001-8001-000000000001')?.stale,
)

const recoveryIds = new Set([
  'e5000001-0001-4001-8001-000000000001',
  'g7000001-0001-4001-8001-000000000001',
])

const savedDur = await libraryDurabilityForRow(
  withStale.find((r) => r.documentId === 'a1000001-0001-4001-8001-000000000001')!,
  recoveryIds,
)
check('saved binding → Saved to file', savedDur.label === 'Saved to file')

const recoveryDur = await libraryDurabilityForRow(
  withStale.find((r) => r.documentId === 'e5000001-0001-4001-8001-000000000001')!,
  recoveryIds,
)
check('recovery without binding → Recovery only', recoveryDur.label === 'Recovery only')

const staleDur = await libraryDurabilityForRow(staleRow!, recoveryIds)
check('stale row → File not found', staleDur.kind === 'file_missing')

const unsavedDur = await libraryDurabilityForRow(
  withStale.find((r) => r.documentId === 'g7000001-0001-4001-8001-000000000001')!,
  recoveryIds,
)
check('recovery with no binding still recovery_only', unsavedDur.label === 'Recovery only')

_resetFileBindingsDbForTests()
_setTestFsaaAvailable(null)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-list-fixture-test passed')
