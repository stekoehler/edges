/**
 * Browser `DocumentStorage` — delegates to IndexedDB autosave + .edges pack/unpack.
 * Phase 0: scaffold only; call sites still use legacy imports until Phase 1 commit 3.
 */

import {
  WORKING_DEBOUNCE_MS,
  VERSION_DEBOUNCE_MS,
  cacheAudioBlob,
  checkpointVersion,
  listProgramVersions,
  listRecoveryPrograms,
  loadCachedAudio,
  loadProgramVersion,
  loadWorkspaceSnapshot,
  discardProgramRecovery,
} from './recoveryCache'
import { createOrchestratedAutosave } from './orchestratedAutosave'
import {
  downloadPackage,
  exportFilename,
  loadPackageFile,
  loadSampleProgramPackage,
  prepareProgramExport,
  workspaceLoadedPackage,
  audioBytesFromBlob,
  mimeFromLoadedAudio,
  unpackPackage,
} from '../../package/edges'
import type { DocumentStorage } from './types'
import type { ProgramDocument } from '../../types'
import {
  bindHandleForDocument,
  fsaaAvailable,
  pickOpenFileHandle,
  pickSaveFileHandle,
  readHandleBytes,
  subscribePendingOpen,
  takePendingOpenHandle,
} from './nativeFile'
import { clearFileBinding, loadFileBinding } from './fileBindings'
import { stashIncomingProgram, takeIncomingProgram } from './incomingProgram'
import { writeProgramToBoundFile as writeBoundFile } from './writeThrough'
import { buildLibraryList } from '../library/libraryList'
import { bindVaultDirectory, getVaultBinding, pickVaultDirectory } from '../library/vault'
import { recordProgramOpened, removeRecent } from '../library/recentsIndex'
import { excludeFromLibrary } from '../library/libraryExclusions'
import { resolveAthleteProfileForProgram } from '../../studio/athleteProfileForProgram'

/** Music the bound file already holds, if it is still this program's track. */
async function musicAlreadyInFile(
  handle: FileSystemFileHandle,
  audioRef: string | undefined,
): Promise<{ audioBytes: Uint8Array; audioMime: string } | null> {
  if (!audioRef) return null
  try {
    const existing = await unpackPackage(await readHandleBytes(handle))
    if (!existing.audioBlob || existing.program.music?.audioRef !== audioRef) return null
    return {
      audioBytes: await audioBytesFromBlob(existing.audioBlob),
      audioMime: mimeFromLoadedAudio(existing.audioBlob),
    }
  } catch {
    return null // unreadable or empty file — nothing to carry over
  }
}

async function packAndWriteProgramToBoundFile(
  program: ProgramDocument,
  options?: { audioBytes?: Uint8Array; audioMime?: string },
): Promise<{ savedAt: number }> {
  const documentId = program.documentId
  if (!documentId) {
    throw new Error('Program has no document id.')
  }
  const binding = await loadFileBinding(documentId)
  if (!binding) {
    throw new Error('No file is associated with this program.')
  }
  const policy = binding.packPolicy
  // A save with no audio in hand (e.g. fired just after the program was closed) must not strip
  // the music from a file that carries it.
  const music = !policy.embedAudio
    ? null
    : options?.audioBytes?.length
      ? { audioBytes: options.audioBytes, audioMime: options.audioMime }
      : await musicAlreadyInFile(binding.handle, program.music?.audioRef)
  const bytes = await prepareProgramExport(program, {
    embedAudio: Boolean(music),
    embedAthlete: policy.embedAthlete,
    audioBytes: music?.audioBytes,
    audioMime: music?.audioMime,
    athleteProfile: resolveAthleteProfileForProgram(program),
  })
  return writeBoundFile(program, bytes)
}

export const documentStorage: DocumentStorage = {
  workingDebounceMs: WORKING_DEBOUNCE_MS,
  versionDebounceMs: VERSION_DEBOUNCE_MS,

  initAutosave: (program, getAudio, getSourceLabel, getAudioMime) =>
    createOrchestratedAutosave(
      program,
      getAudio,
      getSourceLabel,
      getAudioMime,
      audioBytesFromBlob,
      packAndWriteProgramToBoundFile,
    ),
  loadWorkspaceSnapshot,
  listRecoveryPrograms,
  listProgramVersions,
  loadProgramVersion,
  checkpointVersion,
  loadPackageFile,
  loadSampleProgramPackage,
  workspaceLoadedPackage,
  prepareProgramExport,
  exportFilename,
  downloadPackage,
  cacheAudioBlob,
  loadCachedAudio,
  audioBytesFromBlob,
  mimeFromLoadedAudio,

  fsaaAvailable,
  getFileBinding: loadFileBinding,
  pickOpenFileHandle,
  pickSaveFileHandle,
  takePendingOpenHandle,
  subscribePendingOpen,
  stashIncomingProgram,
  takeIncomingProgram,
  bindFile: bindHandleForDocument,
  clearFileBinding,
  writeProgramToBoundFile: packAndWriteProgramToBoundFile,

  listLibraryPrograms: buildLibraryList,
  bindVaultDirectory,
  getVaultBinding,
  pickVaultDirectory,
  recordRecentOpen: recordProgramOpened,
  removeLibraryRecent: removeRecent,
  async removeLibraryProgram(documentId: string): Promise<void> {
    // Clearing recents/recovery/file-binding alone isn't enough for a vault-backed program — the
    // file itself is still sitting in the bound folder, so the very next scan would just re-read
    // and silently re-add the row. excludeFromLibrary hides it from the merged list without
    // touching the file; reopening the program later (recordProgramOpened) un-hides it.
    excludeFromLibrary(documentId)
    await removeRecent(documentId)
    await discardProgramRecovery(documentId)
    await clearFileBinding(documentId)
  },
}
