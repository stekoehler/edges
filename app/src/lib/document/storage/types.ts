/**
 * Document persistence seam — all program load/save/export/autosave flows route here.
 * @see ../ARCHITECTURE.md § Storage
 */

import type { AthleteProfile } from '../../types-athlete'
import type { ProgramDocument, LoadedPackage } from '../../types'
import type { PackPolicy } from './packPolicy'
import type { FileBindingRecord } from './fileBindings'

export type { PackPolicy } from './packPolicy'
export type { DurabilityState } from './durability'

export interface WorkspaceSnapshot {
  program: ProgramDocument
  audio?: ArrayBuffer
  audioMime?: string
  savedAt: number
  sourceLabel?: string
  documentId: string
  dirty?: boolean
  lastFileSaveAt?: number
  packPolicy?: PackPolicy
}

export interface RecoveryProgramSummary {
  documentId: string
  title?: string
  savedAt: number
  dirty: boolean
  sourceLabel?: string
}

export interface ProgramVersionEntry {
  id: number
  documentId: string
  savedAt: number
  label: string
  title?: string
}

export interface ProgramExportOptions {
  embedAudio?: boolean
  audioBytes?: Uint8Array
  audioMime?: string
  createdBy?: string
  embedAthlete?: boolean
  athleteProfile?: AthleteProfile | null
  /** Deliberate share-export choice to drop the athlete link entirely (see PackOptions).
   *  Must never be set by an ordinary local autosave/write-through call. */
  dropAthleteLink?: boolean
}

export interface DocumentStorage {
  readonly workingDebounceMs: number
  readonly versionDebounceMs: number

  initAutosave(
    subscribeProgram: { subscribe: (fn: (v: ProgramDocument | null) => void) => () => void },
    getAudio: () => Blob | null,
    getSourceLabel: () => string | undefined,
    getAudioMime: () => string | undefined,
  ): () => void

  loadWorkspaceSnapshot(documentId?: string): Promise<WorkspaceSnapshot | null>
  listRecoveryPrograms(): Promise<RecoveryProgramSummary[]>

  listProgramVersions(documentId?: string): Promise<ProgramVersionEntry[]>
  loadProgramVersion(id: number, documentId?: string): Promise<ProgramDocument | null>
  checkpointVersion(program: ProgramDocument, label: string): Promise<void>

  loadPackageFile(file: File): Promise<LoadedPackage>
  loadSampleProgramPackage(): Promise<LoadedPackage>
  workspaceLoadedPackage(
    program: ProgramDocument,
    audio?: ArrayBuffer | null,
  ): Promise<LoadedPackage>
  prepareProgramExport(
    program: ProgramDocument,
    options?: ProgramExportOptions,
  ): Promise<Uint8Array>
  exportFilename(title: string | undefined): string
  downloadPackage(blob: Uint8Array, filename: string): void

  cacheAudioBlob(
    audioRef: string,
    blob: Blob,
    mime: string,
    sourceLabel?: string,
  ): Promise<void>
  loadCachedAudio(audioRef: string): Promise<Blob | null>

  audioBytesFromBlob(blob: Blob): Promise<Uint8Array>
  mimeFromLoadedAudio(blob: Blob | null | undefined): string

  fsaaAvailable(): boolean
  getFileBinding(documentId: string): Promise<FileBindingRecord | null>
  pickOpenFileHandle(): Promise<FileSystemFileHandle | null>
  pickSaveFileHandle(suggestedName: string): Promise<FileSystemFileHandle | null>
  /** A file the OS asked us to open (double-clicked). Always null on the web. */
  takePendingOpenHandle(): Promise<FileSystemFileHandle | null>
  /** Fires when the OS hands us a file while the app is already running. No-op on the web. */
  subscribePendingOpen(onPending: () => void): () => void
  /** Hold a received program across the navigation from the receive surface into Studio. */
  stashIncomingProgram(bytes: Uint8Array, name: string): Promise<void>
  /** Collect — and consume — a program handed over by another page on this origin. */
  takeIncomingProgram(): Promise<import('./incomingProgram').IncomingProgram | null>
  bindFile(
    documentId: string,
    handle: FileSystemFileHandle,
    packPolicy?: PackPolicy,
  ): Promise<FileBindingRecord>
  clearFileBinding(documentId: string): Promise<void>
  writeProgramToBoundFile(
    program: ProgramDocument,
    options?: { audioBytes?: Uint8Array; audioMime?: string },
  ): Promise<{ savedAt: number }>

  listLibraryPrograms(
    options?: import('../library/libraryList').LibraryListOptions,
  ): Promise<import('../library/libraryList').LibraryListResult>
  bindVaultDirectory(handle: FileSystemDirectoryHandle): Promise<import('../library/types').VaultBindingRecord>
  getVaultBinding(): Promise<import('../library/types').VaultBindingRecord | null>
  pickVaultDirectory(): Promise<FileSystemDirectoryHandle | null>
  recordRecentOpen(record: import('../library/types').RecentRecord): Promise<void>
  removeLibraryRecent(documentId: string): Promise<void>
  /** Drop recents entry, browser recovery copy, and file binding for a library row. */
  removeLibraryProgram(documentId: string): Promise<void>
}
