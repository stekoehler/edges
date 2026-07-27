/** Library “Continue” row — newest browser recovery session. */

import type { RecoveryProgramSummary } from '../storage/types'
import type { LibraryContinueSession, LibraryProgramRef } from './types'

export function pickContinueSession(
  recovery: RecoveryProgramSummary[],
  programs: LibraryProgramRef[],
): LibraryContinueSession | null {
  const latest = recovery.length
    ? [...recovery].sort((a, b) => b.savedAt - a.savedAt)[0]
    : null
  if (!latest) return null

  const row = programs.find((p) => p.documentId === latest.documentId) ?? null
  const title =
    latest.title?.trim() ||
    row?.title ||
    row?.displayName.replace(/\.edges$/i, '') ||
    'Untitled program'

  return {
    documentId: latest.documentId,
    title,
    savedAt: latest.savedAt,
    dirty: latest.dirty,
    row,
  }
}
