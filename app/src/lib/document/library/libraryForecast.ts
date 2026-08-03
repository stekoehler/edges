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
    // The row's title/skater otherwise only refresh on next open or vault re-scan, so an edit
    // made and autosaved in this session could show correctly on the Continue card (built fresh
    // from `recovery`) while the list row next to it kept showing the pre-edit value.
    if (ws.program.meta?.title) row.title = ws.program.meta.title
    if (ws.program.meta?.skater) row.skater = ws.program.meta.skater
    if (ws.program.competition?.season) row.season = ws.program.competition.season
  }
}
