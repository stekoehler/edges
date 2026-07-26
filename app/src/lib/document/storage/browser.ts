/**
 * Browser `DocumentStorage` — delegates to IndexedDB autosave + .edges pack/unpack.
 * Phase 0: scaffold only; call sites still use legacy imports until Phase 1 commit 3.
 */

import {
  WORKING_DEBOUNCE_MS,
  VERSION_DEBOUNCE_MS,
  cacheAudioBlob,
  checkpointVersion,
  initDocumentAutosave,
  listProgramVersions,
  listRecoveryPrograms,
  loadCachedAudio,
  loadProgramVersion,
  loadWorkspaceSnapshot,
} from './recoveryCache'
import {
  downloadPackage,
  exportFilename,
  loadPackageFile,
  loadSampleProgramPackage,
  prepareProgramExport,
  workspaceLoadedPackage,
  audioBytesFromBlob,
  mimeFromLoadedAudio,
} from '../../package/edges'
import type { DocumentStorage } from './types'
import {
  bindHandleForDocument,
  fsaaAvailable,
  pickOpenFileHandle,
  pickSaveFileHandle,
} from './nativeFile'
import { clearFileBinding, loadFileBinding } from './fileBindings'

export const documentStorage: DocumentStorage = {
  workingDebounceMs: WORKING_DEBOUNCE_MS,
  versionDebounceMs: VERSION_DEBOUNCE_MS,

  initAutosave: initDocumentAutosave,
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
  bindFile: bindHandleForDocument,
  clearFileBinding,
}
