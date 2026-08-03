/**
 * Library list orchestration — vault scan + recents merge.
 */

import { listRecoveryPrograms } from '../storage/recoveryCache'
import { pickContinueSession } from './libraryContinue'
import { injectLibraryDemoRow } from './libraryDemo'
import { overlayRecoveryForecasts } from './libraryForecast'
import { loadExcludedLibraryIds } from './libraryExclusions'
import { loadLastKnownVaultIds, saveLastKnownVaultIds } from './lastKnownVaultMembership'
import { loadRecentRecords, mergeLibraryEntries } from './recentsIndex'
import { markStaleLibraryRows } from './staleRows'
import { getVaultBinding, scanVaultDirectory } from './vault'
import type { LibraryContinueSession, LibraryProgramRef } from './types'

export interface LibraryListResult {
  programs: LibraryProgramRef[]
  vaultDisplayName: string | null
  scanSkipped: number
  /** False when vault is bound but read permission was not granted (not an empty folder). */
  vaultScanAccessible: boolean
  vaultDocumentIds: Set<string>
  recoveryIds: Set<string>
  /** Recovery rows with edits since last file save — separate from Continue. */
  dirtyRecoveryIds: Set<string>
  continueSession: LibraryContinueSession | null
}

export interface LibraryListOptions {
  /** User-gesture only — re-authorize vault read before scan (Rescan button). */
  requestVaultPermission?: boolean
}

/** Programs that left the vault folder but still appear in the merged library list. */
export function listVaultDepartedPrograms(
  previousVaultIds: Set<string>,
  currentVaultIds: Set<string>,
  programs: LibraryProgramRef[],
): string[] {
  if (!previousVaultIds.size) return []
  const inList = new Set(programs.map((p) => p.documentId))
  return [...previousVaultIds].filter((id) => !currentVaultIds.has(id) && inList.has(id))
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
  let vaultScanAccessible = false

  const vault = await getVaultBinding()
  if (vault) {
    vaultDisplayName = vault.displayName
    const scan = await scanVaultDirectory(vault.handle, {
      requestPermission: options?.requestVaultPermission,
    })
    vaultRows = scan.rows
    scanSkipped = scan.skipped
    vaultScanAccessible = scan.accessible
  }

  const vaultDocumentIds = new Set(vaultRows.map((row) => row.documentId))
  const excludedIds = loadExcludedLibraryIds()
  const merged = mergeLibraryEntries(vaultRows, recents).filter(
    (row) => !excludedIds.has(row.documentId),
  )
  let mergedPrograms = await markStaleLibraryRows(merged, vaultDocumentIds)

  // Only compare against / update vault-membership history on a scan that actually completed —
  // a permission-denied or unbound scan must never overwrite history with an empty set, or the
  // next real scan would look like every vault program departed at once.
  if (vault && vaultScanAccessible) {
    const previousVaultIds = loadLastKnownVaultIds()
    const departedIds = new Set(
      listVaultDepartedPrograms(previousVaultIds, vaultDocumentIds, mergedPrograms),
    )
    if (departedIds.size) {
      mergedPrograms = mergedPrograms.map((row) =>
        departedIds.has(row.documentId) ? { ...row, stale: true } : row,
      )
    }
    saveLastKnownVaultIds(vaultDocumentIds)
  }

  const programs = injectLibraryDemoRow(mergedPrograms)
  await overlayRecoveryForecasts(programs, recovery)
  const dirtyRecoveryIds = new Set(recovery.filter((r) => r.dirty).map((r) => r.documentId))
  return {
    programs,
    vaultDisplayName,
    scanSkipped,
    vaultScanAccessible,
    vaultDocumentIds,
    recoveryIds,
    dirtyRecoveryIds,
    continueSession: pickContinueSession(recovery, programs),
  }
}
