/** Persisted file association per program documentId. */

import { openEdgesStudioDb } from './recoveryCache'
import type { PackPolicy } from './packPolicy'
import { DEFAULT_PACK_POLICY } from './packPolicy'

export interface FileBindingRecord {
  documentId: string
  handle: FileSystemFileHandle
  displayName: string
  lastFileSaveAt: number | null
  packPolicy: PackPolicy
  createdAt: number
}

const BINDINGS_STORE = 'fileBindings'

let _testBindings: Map<string, FileBindingRecord> | null = null
/** Session fallback when IndexedDB cannot clone/persist handles (vault scan handles, etc.). */
const _sessionBindings = new Map<string, FileBindingRecord>()

/** Test-only — in-memory bindings instead of IndexedDB. */
export function _setTestFileBindings(store: Map<string, FileBindingRecord> | null): void {
  _testBindings = store
}

export function _resetFileBindingsDbForTests(): void {
  _testBindings = null
  _sessionBindings.clear()
}

export function persistFileBindingRecord(record: FileBindingRecord): FileBindingRecord {
  return {
    documentId: record.documentId,
    handle: record.handle,
    displayName: record.displayName,
    lastFileSaveAt: record.lastFileSaveAt ?? null,
    packPolicy: {
      embedAudio: Boolean(record.packPolicy?.embedAudio),
      embedAthlete: Boolean(record.packPolicy?.embedAthlete),
    },
    createdAt: record.createdAt || Date.now(),
  }
}

export async function saveFileBinding(record: FileBindingRecord): Promise<void> {
  const row = persistFileBindingRecord(record)
  _sessionBindings.set(row.documentId, row)

  if (_testBindings) {
    _testBindings.set(row.documentId, row)
    return
  }

  try {
    const db = await openEdgesStudioDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BINDINGS_STORE, 'readwrite')
      tx.objectStore(BINDINGS_STORE).put(row, row.documentId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('file binding write failed'))
    })
  } catch (err) {
    console.warn('[edges] file binding not persisted to IndexedDB:', err)
  }
}

export async function loadFileBinding(documentId: string): Promise<FileBindingRecord | null> {
  if (_testBindings) {
    return _testBindings.get(documentId) ?? null
  }

  const session = _sessionBindings.get(documentId)
  if (session) return session

  try {
    const db = await openEdgesStudioDb()
    const row = await new Promise<FileBindingRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(BINDINGS_STORE, 'readonly')
      const req = tx.objectStore(BINDINGS_STORE).get(documentId)
      req.onsuccess = () => resolve(req.result as FileBindingRecord | undefined)
      req.onerror = () => reject(req.error ?? new Error('file binding read failed'))
    })
    if (!row) return null
    const normalized = persistFileBindingRecord(row)
    _sessionBindings.set(documentId, normalized)
    return normalized
  } catch {
    return null
  }
}

export async function clearFileBinding(documentId: string): Promise<void> {
  _sessionBindings.delete(documentId)
  if (_testBindings) {
    _testBindings.delete(documentId)
    return
  }
  try {
    const db = await openEdgesStudioDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BINDINGS_STORE, 'readwrite')
      tx.objectStore(BINDINGS_STORE).delete(documentId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('file binding delete failed'))
    })
  } catch {
    /* best-effort */
  }
}

export function createFileBinding(
  documentId: string,
  handle: FileSystemFileHandle,
  displayName: string,
  packPolicy: PackPolicy = DEFAULT_PACK_POLICY,
): FileBindingRecord {
  return persistFileBindingRecord({
    documentId,
    handle,
    displayName,
    lastFileSaveAt: null,
    packPolicy,
    createdAt: Date.now(),
  })
}
