/**
 * Mark library rows whose file bindings point at missing files.
 */

import { loadFileBinding } from '../storage/fileBindings'
import { resolveFileError } from '../storage/nativeFile'
import type { LibraryProgramRef } from './types'

async function bindingFileMissing(documentId: string): Promise<boolean> {
  const binding = await loadFileBinding(documentId)
  if (!binding?.handle?.getFile) return false
  try {
    await binding.handle.getFile()
    return false
  } catch (err) {
    return resolveFileError(err).code === 'file_missing'
  }
}

/**
 * Rows in the vault scan are authoritative; recents-only rows with a broken binding are stale.
 */
export async function markStaleLibraryRows(
  rows: LibraryProgramRef[],
  vaultDocumentIds: Set<string>,
): Promise<LibraryProgramRef[]> {
  const out: LibraryProgramRef[] = []
  for (const row of rows) {
    if (row.source === 'vault' || vaultDocumentIds.has(row.documentId)) {
      out.push(row)
      continue
    }
    const missing = await bindingFileMissing(row.documentId)
    out.push(missing ? { ...row, stale: true } : row)
  }
  return out
}
