/** Live score forecast for library rows — recovery cache overrides stale manifest stamps. */

import { buildLibraryStamp } from '../../package/libraryStamp'
import { resolveAthleteProfileForProgram } from '../../studio/athleteProfileForProgram'
import { loadWorkspaceSnapshot } from '../storage/recoveryCache'
import type { RecoveryProgramSummary } from '../storage/types'
import type { LibraryProgramRef } from './types'

export async function overlayRecoveryForecasts(
  programs: LibraryProgramRef[],
  recovery: RecoveryProgramSummary[],
): Promise<void> {
  for (const entry of recovery) {
    const row = programs.find((p) => p.documentId === entry.documentId)
    if (!row) continue
    const ws = await loadWorkspaceSnapshot(entry.documentId)
    if (!ws?.program) continue
    row.library = buildLibraryStamp(ws.program, resolveAthleteProfileForProgram(ws.program))
    row.lastModifiedAt = Math.max(row.lastModifiedAt ?? 0, entry.savedAt)
  }
}
