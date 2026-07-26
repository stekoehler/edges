/**
 * Recovery cache + version history — re-exports from storage/recoveryCache.ts.
 * @deprecated Import from document/storage/recoveryCache for new code.
 */

export {
  WORKING_DEBOUNCE_MS,
  VERSION_DEBOUNCE_MS,
  cacheAudioBlob,
  checkpointVersion,
  discardProgramRecovery,
  ensureProgramDocumentId,
  formatVersionWhen,
  getActiveDocumentId,
  initDocumentAutosave,
  listProgramVersions,
  listRecoveryPrograms,
  loadCachedAudio,
  loadProgramVersion,
  loadWorkspaceSnapshot,
  scheduleVersionAutosave,
  scheduleWorkingAutosave,
  setActiveDocumentId,
  type ProgramVersionEntry,
  type RecoveryProgramSummary,
  type WorkspaceSnapshot,
} from '../document/storage/recoveryCache'

export { autosaveAt, autosaveStatus, type AutosaveStatus } from '../document/storage/durability'
export {
  durabilityAt,
  durabilityStatus,
  type DurabilityState,
} from '../document/storage/durability'
export { durabilityHint } from '../document/storage/durabilityCopy'
