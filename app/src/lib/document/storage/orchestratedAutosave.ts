/**
 * Autosave orchestration — recovery cache + optional file write-through.
 */

import type { ProgramDocument } from '../../types'
import {
  WORKING_DEBOUNCE_MS,
  initDocumentAutosave,
  markWorkspaceFileSynced,
} from './recoveryCache'
import { loadFileBinding } from './fileBindings'
import { fsaaAvailable, queryFilePermission } from './nativeFile'
import { syncLegacyAutosaveStores } from './durability'

export const FILE_WRITE_DEBOUNCE_MS = 600

export type WriteProgramToFile = (
  program: ProgramDocument,
  options?: { audioBytes?: Uint8Array; audioMime?: string },
) => Promise<{ savedAt: number }>

export function createOrchestratedAutosave(
  program: { subscribe: (fn: (v: ProgramDocument | null) => void) => () => void },
  getAudio: () => Blob | null,
  getSourceLabel: () => string | undefined,
  getAudioMime: () => string | undefined,
  audioBytesFromBlob: (blob: Blob) => Promise<Uint8Array>,
  writeProgramToFile: WriteProgramToFile,
): () => void {
  const stopRecovery = initDocumentAutosave(program, getAudio, getSourceLabel, getAudioMime)

  let fileTimer: ReturnType<typeof setTimeout> | null = null
  let fileWriteGen = 0

  const stopFile = program.subscribe((doc) => {
    if (!doc?.documentId) return
    const gen = ++fileWriteGen
    if (fileTimer) clearTimeout(fileTimer)
    fileTimer = setTimeout(() => {
      fileTimer = null
      void flushFileWrite(
        doc,
        () => gen === fileWriteGen,
        getAudio,
        getAudioMime,
        audioBytesFromBlob,
        writeProgramToFile,
      )
    }, FILE_WRITE_DEBOUNCE_MS)
  })

  return () => {
    stopRecovery()
    stopFile()
    if (fileTimer) clearTimeout(fileTimer)
  }
}

/** Test-only — invoke file flush without debounce. */
export async function flushFileWriteForTest(
  program: ProgramDocument,
  getAudio: () => Blob | null,
  getAudioMime: () => string | undefined,
  audioBytesFromBlob: (blob: Blob) => Promise<Uint8Array>,
  writeProgramToFile: WriteProgramToFile,
): Promise<void> {
  return flushFileWrite(program, () => true, getAudio, getAudioMime, audioBytesFromBlob, writeProgramToFile)
}

async function flushFileWrite(
  program: ProgramDocument,
  /** False once a newer edit has been scheduled while this write was running. */
  isLatest: () => boolean,
  getAudio: () => Blob | null,
  getAudioMime: () => string | undefined,
  audioBytesFromBlob: (blob: Blob) => Promise<Uint8Array>,
  writeProgramToFile: WriteProgramToFile,
): Promise<void> {
  const documentId = program.documentId
  if (!documentId) return
  // Read before the first await: another program may be open by the time the write starts.
  const audioBlob = getAudio()
  const audioMime = getAudioMime()

  const binding = await loadFileBinding(documentId)
  if (!binding) {
    syncLegacyAutosaveStores('file_unsaved', null)
    return
  }

  if (!fsaaAvailable()) {
    syncLegacyAutosaveStores('file_unsaved', null)
    return
  }

  const permission = await queryFilePermission(binding.handle, 'readwrite')
  if (permission !== 'granted') {
    syncLegacyAutosaveStores('file_permission_needed', null)
    return
  }

  let savedAt: number
  try {
    const audioBytes =
      audioBlob && binding.packPolicy.embedAudio ? await audioBytesFromBlob(audioBlob) : undefined
    ;({ savedAt } = await writeProgramToFile(program, {
      audioBytes,
      audioMime,
    }))
  } catch {
    /* writeProgramToBoundFile sets file_error */
    return
  }
  if (!isLatest()) return
  try {
    await markWorkspaceFileSynced(documentId, savedAt)
  } catch (err) {
    // The file write itself already succeeded (durabilityStatus is file_saved) — this only
    // failed to clear the recovery-cache's own dirty flag, so Library/Recovery screens could
    // keep flagging an already-saved document as unsaved. Log it rather than let it look like
    // the save itself silently failed.
    console.error('[ERROR]: workspace dirty-flag sync failed after a successful file save', err)
  }
}

export { WORKING_DEBOUNCE_MS }
