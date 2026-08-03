/**
 * Two library-list bugs found while auditing vault/library scanning for the same silent-
 * staleness class already fixed elsewhere this session:
 *
 * 1. "Remove from library" cleared recents/recovery/file-binding but never excluded the
 *    documentId itself, so a vault-backed program's row silently reappeared on the very next
 *    scan (the file is still sitting in the vault folder). Fixed via a small excluded-ids list
 *    (libraryExclusions.ts), cleared again when the program is deliberately reopened.
 * 2. overlayRecoveryForecasts refreshed the library-stamp (BV/TSS) from the live workspace
 *    snapshot but never the row's title/skater/season, so an edited-and-autosaved title could
 *    show correctly on the "Continue" card while the list row next to it kept showing the old
 *    value until reopened or re-scanned from a vault file.
 *
 * Run: npx vite-node scripts/library-exclusion-and-refresh-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import assert from 'node:assert/strict'
import { buildLibraryList } from '../src/lib/document/library/libraryList'
import { overlayRecoveryForecasts } from '../src/lib/document/library/libraryForecast'
import { recordProgramOpened } from '../src/lib/document/library/recentsIndex'
import {
  _setTestVaultBinding,
  _setTestVaultScanResults,
} from '../src/lib/document/library/vault'
import {
  _resetRecoveryCacheForTests,
  scheduleWorkingAutosave,
  flushPendingWorkspaceAutosave,
} from '../src/lib/document/storage/recoveryCache'
import { createBlankProgram } from '../src/lib/package/programFactory'
import type { LibraryProgramRef } from '../src/lib/document/library/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  _resetRecoveryCacheForTests()

  const documentId = 'vault-doc-1'
  const vaultRow: LibraryProgramRef = {
    documentId,
    displayName: 'program.edges',
    title: 'Old Title',
    lastOpenedAt: 0,
    lastModifiedAt: Date.now(),
    source: 'vault',
  }
  _setTestVaultBinding({
    displayName: 'Test Vault',
    handle: {} as unknown as FileSystemDirectoryHandle,
    boundAt: Date.now(),
  })
  _setTestVaultScanResults([vaultRow])

  // 1. Program shows before removal.
  const before = await buildLibraryList()
  check('program appears before removal', before.programs.some((p) => p.documentId === documentId))

  // 2. "Remove from library" — same effect as documentStorage.removeLibraryProgram's exclusion
  // half (the recents/recovery/binding clears are exercised by other tests already).
  const { excludeFromLibrary } = await import('../src/lib/document/library/libraryExclusions')
  excludeFromLibrary(documentId)
  const afterRemove = await buildLibraryList()
  check(
    'removed program does not reappear even though the vault scan still returns it',
    !afterRemove.programs.some((p) => p.documentId === documentId),
  )

  // 3. Deliberately reopening the program un-hides it.
  await recordProgramOpened({
    documentId,
    displayName: 'program.edges',
    title: 'Old Title',
    lastOpenedAt: Date.now(),
    source: 'opened',
  })
  const afterReopen = await buildLibraryList()
  check(
    'reopening the program un-hides it from the library list',
    afterReopen.programs.some((p) => p.documentId === documentId),
  )

  // 4. overlayRecoveryForecasts refreshes title/skater/season from the live workspace snapshot,
  // not just the score forecast.
  const editedProgram = createBlankProgram({ title: 'New Edited Title' })
  const editedId = editedProgram.documentId!
  editedProgram.meta = { ...editedProgram.meta, skater: 'Nora K.' }
  editedProgram.competition = { ...editedProgram.competition, season: '2026-27' }
  scheduleWorkingAutosave(editedProgram)
  await flushPendingWorkspaceAutosave()

  const staleRow: LibraryProgramRef = {
    documentId: editedId,
    displayName: 'edited.edges',
    title: 'Stale Old Title',
    lastOpenedAt: 0,
    source: 'opened',
  }
  const programs = [staleRow]
  const recovery = [{ documentId: editedId, savedAt: Date.now(), dirty: true, title: 'New Edited Title' }]
  await overlayRecoveryForecasts(programs, recovery)
  check('list row title refreshed from the live snapshot', staleRow.title === 'New Edited Title')
  check('list row skater refreshed from the live snapshot', staleRow.skater === 'Nora K.')
  check('list row season refreshed from the live snapshot', staleRow.season === '2026-27')

  _setTestVaultBinding(null)
  _setTestVaultScanResults(null)
  _resetRecoveryCacheForTests()

  if (failed) {
    console.error(`[ERROR]: ${failed} library-exclusion-and-refresh test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: library-exclusion-and-refresh tests passed')
}

main()
