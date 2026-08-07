/**
 * Vault folder binding + directory scan (Chromium FSAA).
 */

import { readManifestFromPackage } from '../../package/readManifest'
import { directoryFromPath, directoryPath, pickDirectoryHandle } from '../storage/nativeFile'
import { openEdgesStudioDb } from '../storage/recoveryCache'
import type { LibraryProgramRef, VaultBindingRecord } from './types'

const STORE = 'vaultBinding'
const VAULT_KEY = 'primary'
const PER_FILE_TIMEOUT_MS = 3000

export interface VaultScanOptions {
  /** User-gesture only — never set on library boot / autoscan. */
  requestPermission?: boolean
}

/**
 * Query (and optionally request) read access to a bound vault folder.
 * `request: true` must only run inside a click handler (Rescan, Choose folder).
 */
export async function vaultDirectoryReadAccess(
  handle: FileSystemDirectoryHandle,
  options?: { request?: boolean },
): Promise<boolean> {
  if (!handle.queryPermission) return true
  const state = await handle.queryPermission({ mode: 'read' })
  if (state === 'granted') return true
  if (!options?.request || !handle.requestPermission) return false
  try {
    const requested = await handle.requestPermission({ mode: 'read' })
    return requested === 'granted'
  } catch {
    return false
  }
}

/**
 * Query (and optionally request) *write* access to the bound vault folder.
 *
 * Kept separate from the read path on purpose. The folder is picked with `mode: 'read'`, so
 * Chrome's stronger "edit files in this folder" prompt appears only for a coach who actually keeps
 * a program someone sent her — a coach who only ever browses her own folder never sees it.
 *
 * `request: true` must only run inside a click handler (the Keep action).
 */
export async function vaultDirectoryWriteAccess(
  handle: FileSystemDirectoryHandle,
  options?: { request?: boolean },
): Promise<boolean> {
  if (!handle.queryPermission) return true
  const state = await handle.queryPermission({ mode: 'readwrite' })
  if (state === 'granted') return true
  if (!options?.request || !handle.requestPermission) return false
  try {
    const requested = await handle.requestPermission({ mode: 'readwrite' })
    return requested === 'granted'
  } catch {
    return false
  }
}

/** True when the vault folder already holds a file by this name. Read access is enough. */
export async function vaultFileExists(displayName: string): Promise<boolean> {
  const vault = await getVaultBinding()
  if (!vault?.handle) return false
  try {
    await vault.handle.getFileHandle(displayName)
    return true
  } catch {
    return false
  }
}

/**
 * Create (or open) a file *inside* the bound vault folder.
 *
 * The only `{ create: true }` in the codebase — the one call that can put a new program into the
 * coach's library folder rather than wherever a download happened to land.
 */
export async function createVaultFileHandle(
  displayName: string,
  options?: { requestPermission?: boolean },
): Promise<FileSystemFileHandle | null> {
  const vault = await getVaultBinding()
  if (!vault?.handle) return null
  try {
    const canWrite = await vaultDirectoryWriteAccess(vault.handle, {
      request: options?.requestPermission,
    })
    if (!canWrite) return null
    return await vault.handle.getFileHandle(displayName, { create: true })
  } catch {
    return null
  }
}

/**
 * Delete a file from the vault folder.
 *
 * Used only to clean up a file we just created and then failed to write — a zero-byte `.edges`
 * left in the folder would show up in the next scan as a corrupt program the coach never made
 * (E7: never leave a partial file behind).
 */
export async function removeVaultFile(displayName: string): Promise<void> {
  const vault = await getVaultBinding()
  if (!vault?.handle?.removeEntry) return
  try {
    await vault.handle.removeEntry(displayName)
  } catch {
    /* best effort — the write failure is the error worth surfacing, not this */
  }
}

let _testVault: VaultBindingRecord | null | undefined = undefined
let _testScanResults: LibraryProgramRef[] | null = null
let _sessionVault: VaultBindingRecord | null = null

export function _setTestVaultBinding(record: VaultBindingRecord | null): void {
  _testVault = record
}

export function _setTestVaultScanResults(rows: LibraryProgramRef[] | null): void {
  _testScanResults = rows
}

export async function getVaultBinding(): Promise<VaultBindingRecord | null> {
  if (_testVault !== undefined) return _testVault
  if (_sessionVault) return _sessionVault
  try {
    const db = await openEdgesStudioDb()
    const row = await new Promise<VaultBindingRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly')
      const req = tx.objectStore(STORE).get(VAULT_KEY)
      req.onsuccess = () => resolve(req.result as VaultBindingRecord | undefined)
      req.onerror = () => reject(req.error ?? new Error('vault binding read failed'))
    })
    if (!row) return null
    // Desktop stores a path, not a handle — rebuild it so callers see one shape on both platforms.
    if (!row.handle && row.path) {
      const handle = directoryFromPath(row.path)
      return handle ? { ...row, handle } : null
    }
    return row
  } catch {
    return null
  }
}

export async function bindVaultDirectory(handle: FileSystemDirectoryHandle): Promise<VaultBindingRecord> {
  const path = directoryPath(handle)
  const record: VaultBindingRecord = {
    displayName: handle.name,
    handle,
    boundAt: Date.now(),
    ...(path ? { path } : {}),
  }
  if (_testVault !== undefined) {
    _testVault = record
    return record
  }
  _sessionVault = record
  try {
    const db = await openEdgesStudioDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      // A desktop handle carries functions and cannot be structured-cloned, so only the path goes
      // in — `getVaultBinding` rebuilds the handle from it. Storing the record as-is would throw
      // DataCloneError, fall back to session memory, and lose the folder on every restart.
      tx.objectStore(STORE).put(path ? { ...record, handle: undefined, path } : record, VAULT_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('vault binding write failed'))
    })
  } catch (err) {
    console.warn('[edges] vault binding not persisted to IndexedDB:', err)
  }
  return record
}

export async function pickVaultDirectory(): Promise<FileSystemDirectoryHandle | null> {
  return pickDirectoryHandle()
}

export async function scanVaultDirectory(
  handle: FileSystemDirectoryHandle,
  options?: VaultScanOptions,
): Promise<{ rows: LibraryProgramRef[]; skipped: number; accessible: boolean }> {
  if (_testScanResults) {
    return { rows: _testScanResults, skipped: 0, accessible: true }
  }

  const canRead = await vaultDirectoryReadAccess(handle, {
    request: options?.requestPermission,
  })
  if (!canRead) return { rows: [], skipped: 0, accessible: false }

  const rows: LibraryProgramRef[] = []
  let skipped = 0
  const now = Date.now()

  for await (const entry of handle.values()) {
    if (entry.kind !== 'file' || !entry.name.endsWith('.edges')) continue
    try {
      const fileHandle = entry as FileSystemFileHandle
      const file = await withTimeout(fileHandle.getFile(), PER_FILE_TIMEOUT_MS)
      const bytes = new Uint8Array(await file.arrayBuffer())
      const { manifest } = readManifestFromPackage(bytes)
      const summary = manifest.program
      const documentId = summary.documentId
      if (!documentId) {
        skipped++
        continue
      }
      rows.push({
        documentId,
        displayName: entry.name,
        title: summary.title,
        skater: summary.skater,
        season: summary.season,
        lastOpenedAt: 0,
        lastModifiedAt: file.lastModified || Date.parse(manifest.createdUtc) || now,
        source: 'vault',
        library: manifest.library,
        manifestCreatedUtc: manifest.createdUtc,
        fileHandle,
      })
    } catch {
      skipped++
    }
  }

  return { rows, skipped, accessible: true }
}

/** Resolve a vault file by name from the bound folder (no picker). */
export async function resolveVaultFileHandle(
  displayName: string,
  options?: { requestPermission?: boolean },
): Promise<FileSystemFileHandle | null> {
  const vault = await getVaultBinding()
  if (!vault?.handle) return null
  try {
    const canRead = await vaultDirectoryReadAccess(vault.handle, {
      request: options?.requestPermission,
    })
    if (!canRead) return null
    return await vault.handle.getFileHandle(displayName)
  } catch {
    return null
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms)
    promise
      .then((v) => {
        clearTimeout(timer)
        resolve(v)
      })
      .catch((e) => {
        clearTimeout(timer)
        reject(e)
      })
  })
}
