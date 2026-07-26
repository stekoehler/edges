/**
 * Library list orchestration — vault scan + recents merge.
 */

import { listRecoveryPrograms } from '../storage/recoveryCache'
import { loadRecentRecords, mergeLibraryEntries } from './recentsIndex'
import { getVaultBinding, scanVaultDirectory } from './vault'
import type { LibraryProgramRef } from './types'

export interface LibraryListResult {
  programs: LibraryProgramRef[]
  vaultDisplayName: string | null
  scanSkipped: number
  recoveryIds: Set<string>
}

export async function buildLibraryList(): Promise<LibraryListResult> {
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
    const scan = await scanVaultDirectory(vault.handle)
    vaultRows = scan.rows
    scanSkipped = scan.skipped
  }

  const programs = mergeLibraryEntries(vaultRows, recents)
  return { programs, vaultDisplayName, scanSkipped, recoveryIds }
}
