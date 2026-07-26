/**
 * Durable file write-through — atomic write of pre-packed bytes to bound FSAA handle.
 */

import type { ProgramDocument } from '../../types'
import { loadFileBinding, saveFileBinding } from './fileBindings'
import { saveLastKnownGood } from './lastKnownGood'
import { FileStorageError, readHandleBytes, writePackageAtomically } from './nativeFile'
import { syncDurabilityFromStorageError, syncLegacyAutosaveStores } from './durability'

export async function writeProgramToBoundFile(
  program: ProgramDocument,
  bytes: Uint8Array,
): Promise<{ savedAt: number }> {
  const documentId = program.documentId
  if (!documentId) {
    throw new FileStorageError('unsupported', 'Program has no document id.')
  }

  const binding = await loadFileBinding(documentId)
  if (!binding) {
    throw new FileStorageError('unsupported', 'No file is associated with this program.')
  }

  syncLegacyAutosaveStores('file_saving', null)

  try {
    const existing = await readHandleBytes(binding.handle).catch((err) => {
      if (err instanceof FileStorageError && err.code === 'file_missing') {
        syncDurabilityFromStorageError(err)
        throw err
      }
      return null
    })
    if (existing?.length) {
      await saveLastKnownGood(documentId, existing)
    }

    await writePackageAtomically(binding.handle, bytes)
    const savedAt = Date.now()
    await saveFileBinding({
      ...binding,
      lastFileSaveAt: savedAt,
      displayName: binding.handle.name,
    })
    syncLegacyAutosaveStores('file_saved', savedAt)
    return { savedAt }
  } catch (err) {
    syncDurabilityFromStorageError(err)
    throw err
  }
}
