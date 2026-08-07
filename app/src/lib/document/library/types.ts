/** Library index types — coach-local, not in .edges files. */

import type { PackageManifest } from '../../types'

export type LibraryProgramSource = 'vault' | 'opened' | 'recovery'

export interface LibraryProgramRef {
  documentId: string
  displayName: string
  title?: string
  skater?: string
  season?: string
  lastOpenedAt: number
  lastModifiedAt?: number
  source: LibraryProgramSource
  stale?: boolean
  library?: PackageManifest['library']
  manifestCreatedUtc?: string
  /** Session-only handle from vault scan — not persisted. */
  fileHandle?: FileSystemFileHandle
  /** Bundled sample — opens via loadSampleProgramPackage, not file binding. */
  isDemoSample?: boolean
}

export interface RecentRecord {
  documentId: string
  displayName: string
  title?: string
  skater?: string
  season?: string
  lastOpenedAt: number
  lastModifiedAt?: number
  source: LibraryProgramSource
}

export interface VaultBindingRecord {
  displayName: string
  handle: FileSystemDirectoryHandle
  boundAt: number
  /**
   * Filesystem path, on platforms that have one (desktop).
   *
   * A desktop directory handle carries functions, so IndexedDB cannot structured-clone it and the
   * whole record fails to persist — the vault would be forgotten on every restart. The path is
   * what survives; the handle is rebuilt from it on load. Absent in a browser, where a handle is
   * opaque and clones fine on its own.
   */
  path?: string
}

/** Newest browser recovery copy — surfaced as Library “Continue” (not a blocking modal). */
export interface LibraryContinueSession {
  documentId: string
  title: string
  savedAt: number
  dirty: boolean
  row: LibraryProgramRef | null
}
