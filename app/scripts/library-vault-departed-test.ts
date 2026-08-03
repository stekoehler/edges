/**
 * A vault-backed program with no separate File System Access binding (never individually
 * opened via the native picker — only ever seen through vault folder scans) had nothing to
 * check its liveness against once it left the vault folder: `bindingFileMissing` returns
 * false when there's no binding at all, so `markStaleLibraryRows`'s binding-liveness path can
 * never catch it. `listVaultDepartedPrograms` existed to solve exactly this (compare a
 * *previous* scan's vault ids against the current one) but nothing persisted "last known
 * vault membership" to call it correctly — this test exercises that wiring end to end.
 * Run: npx vite-node scripts/library-vault-departed-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { buildLibraryList } from '../src/lib/document/library/libraryList'
import { loadLastKnownVaultIds } from '../src/lib/document/library/lastKnownVaultMembership'
import { recordProgramOpened } from '../src/lib/document/library/recentsIndex'
import { _setTestVaultBinding, _setTestVaultScanResults } from '../src/lib/document/library/vault'
import { _resetRecoveryCacheForTests } from '../src/lib/document/storage/recoveryCache'
import type { LibraryProgramRef } from '../src/lib/document/library/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function vaultRow(documentId: string, displayName: string): LibraryProgramRef {
  return { documentId, displayName, title: displayName, lastOpenedAt: 0, source: 'vault' }
}

async function main() {
  _resetRecoveryCacheForTests()
  localStorage.removeItem('edges.library.lastVaultIds.v1')

  const keptId = 'vault-kept-1'
  const departedId = 'vault-departed-1'

  _setTestVaultBinding({
    displayName: 'Test Vault',
    handle: {} as unknown as FileSystemDirectoryHandle,
    boundAt: Date.now(),
  })

  // First scan: both programs present. Neither has an FSAA binding — only ever seen via the
  // vault folder itself. The departed one also needs an independent recents entry (the coach
  // opened it once) so it still has a reason to appear in the list after it leaves the vault —
  // matching listVaultDepartedPrograms's own contract ("still appear in the merged list").
  _setTestVaultScanResults([vaultRow(keptId, 'kept.edges'), vaultRow(departedId, 'departed.edges')])
  await recordProgramOpened({
    documentId: departedId,
    displayName: 'departed.edges',
    lastOpenedAt: Date.now(),
    source: 'opened',
  })

  const first = await buildLibraryList()
  check('kept program present, not stale', first.programs.some((p) => p.documentId === keptId && !p.stale))
  check(
    'departed program present, not yet stale (still in vault this scan)',
    first.programs.some((p) => p.documentId === departedId && !p.stale),
  )
  check(
    'vault membership persisted after a successful scan',
    loadLastKnownVaultIds().has(keptId) && loadLastKnownVaultIds().has(departedId),
  )

  // Second scan: the file is gone from the vault folder (renamed/moved/deleted outside the
  // app) — no binding exists to catch this via the missing-file path, so this is the only
  // detection mechanism available.
  _setTestVaultScanResults([vaultRow(keptId, 'kept.edges')])
  const second = await buildLibraryList()

  const keptRow = second.programs.find((p) => p.documentId === keptId)
  const departedRow = second.programs.find((p) => p.documentId === departedId)
  check('kept program still not stale', keptRow != null && !keptRow.stale)
  check('departed program now flagged stale', departedRow != null && departedRow.stale === true)
  check(
    'vault membership updated to the new (smaller) scan',
    loadLastKnownVaultIds().has(keptId) && !loadLastKnownVaultIds().has(departedId),
  )

  // A scan that comes back inaccessible (permission not (re-)granted) must not wipe history —
  // otherwise the next real scan would look like a mass departure.
  _setTestVaultScanResults(null)
  _setTestVaultBinding({
    displayName: 'Test Vault',
    handle: {
      values: () => {
        throw new Error('should not be called — permission denied path')
      },
      queryPermission: async () => 'denied' as PermissionState,
      requestPermission: async () => 'denied' as PermissionState,
    } as unknown as FileSystemDirectoryHandle,
    boundAt: Date.now(),
  })
  await buildLibraryList()
  check(
    'an inaccessible scan does not overwrite last-known vault membership',
    loadLastKnownVaultIds().has(keptId),
  )

  _setTestVaultBinding(null)
  _setTestVaultScanResults(null)
  _resetRecoveryCacheForTests()

  if (failed) {
    console.error(`[ERROR]: ${failed} library-vault-departed test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: library-vault-departed-test passed')
}

main()
