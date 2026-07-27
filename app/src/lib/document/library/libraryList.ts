/**
 * Library list orchestration — vault scan + recents merge.
 */

import { listRecoveryPrograms } from '../storage/recoveryCache'
import { pickContinueSession } from './libraryContinue'
import { overlayRecoveryForecasts } from './libraryForecast'
import { loadRecentRecords, mergeLibraryEntries } from './recentsIndex'
import { markStaleLibraryRows } from './staleRows'
import { getVaultBinding, scanVaultDirectory } from './vault'
import type { LibraryContinueSession, LibraryProgramRef } from './types'

export interface LibraryListResult {
  programs: LibraryProgramRef[]
  vaultDisplayName: string | null
  scanSkipped: number
  recoveryIds: Set<string>
  /** Recovery rows with edits since last file save — separate from Continue. */
  dirtyRecoveryIds: Set<string>
  continueSession: LibraryContinueSession | null
}

export interface LibraryListOptions {
  /** User-gesture only — re-authorize vault read before scan (Rescan button). */
  requestVaultPermission?: boolean
}

export async function buildLibraryList(
  options?: LibraryListOptions,
): Promise<LibraryListResult> {
  const recovery = await listRecoveryPrograms()
  const recoveryIds = new Set(recovery.map((r) => r.documentId))

  const recents = await loadRecentRecords()

  for (const r of recovery) {
    if (!recents.some((x) => x.documentId === r.documentId)) {
      recents.push({
        documentId: r.documentId,
        displayName: r.title ? `${r.title}.edges` : 'program.edges',
        title: r.title,
        lastOpenedAt: r.savedAt,
        source: 'recovery',
      })
    }
  }

  let vaultRows: LibraryProgramRef[] = []
  let scanSkipped = 0
  let vaultDisplayName: string | null = null

  const vault = await getVaultBinding()
  if (vault) {
    vaultDisplayName = vault.displayName
    const scan = await scanVaultDirectory(vault.handle, {
      requestPermission: options?.requestVaultPermission,
    })
    vaultRows = scan.rows
    scanSkipped = scan.skipped
  }

  const programs = await markStaleLibraryRows(
    mergeLibraryEntries(vaultRows, recents),
    new Set(vaultRows.map((row) => row.documentId)),
  )
  await overlayRecoveryForecasts(programs, recovery)
  const dirtyRecoveryIds = new Set(recovery.filter((r) => r.dirty).map((r) => r.documentId))
  return {
    programs,
    vaultDisplayName,
    scanSkipped,
    recoveryIds,
    dirtyRecoveryIds,
    continueSession: pickContinueSession(recovery, programs),
  }
}
