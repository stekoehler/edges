/** Finds edits that exist only in this browser's recovery copy, not in the file being opened. */

import type { ProgramDocument } from '../types'
import { applySequenceSync } from './core'
import { loadWorkspaceSnapshot, type WorkspaceSnapshot } from './storage/recoveryCache'

/** Key-order-independent content; `meta.pcs` is a snapshot stamped at export, not an edit. */
function contentKey(doc: ProgramDocument): string {
  const { pcs: _pcs, ...meta } = (doc.meta ?? {}) as Record<string, unknown>
  return JSON.stringify({ ...doc, meta }, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : value,
  )
}

export async function findUnsavedBrowserCopy(
  fileProgram: ProgramDocument,
): Promise<WorkspaceSnapshot | null> {
  if (!fileProgram.documentId) return null
  const copy = await loadWorkspaceSnapshot(fileProgram.documentId)
  if (!copy?.program || copy.dirty === false) return null
  const same = contentKey(applySequenceSync(copy.program)) === contentKey(applySequenceSync(fileProgram))
  return same ? null : copy
}
