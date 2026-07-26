/** Persisted file association per program documentId. */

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

let dbPromise: Promise<IDBDatabase> | null = null
let _testBindings: Map<string, FileBindingRecord> | null = null

/** Test-only — in-memory bindings instead of IndexedDB. */
export function _setTestFileBindings(store: Map<string, FileBindingRecord> | null): void {
  _testBindings = store
}

export function _resetFileBindingsDbForTests(): void {
  dbPromise = null
  _testBindings = null
}

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('edges-studio', 4)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
    })
  }
  return dbPromise
}

export async function saveFileBinding(record: FileBindingRecord): Promise<void> {
  if (_testBindings) {
    _testBindings.set(record.documentId, record)
    return
  }
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BINDINGS_STORE, 'readwrite')
    tx.objectStore(BINDINGS_STORE).put(record, record.documentId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('file binding write failed'))
  })
}

export async function loadFileBinding(documentId: string): Promise<FileBindingRecord | null> {
  if (_testBindings) {
    return _testBindings.get(documentId) ?? null
  }
  try {
    const db = await openDb()
    const row = await new Promise<FileBindingRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(BINDINGS_STORE, 'readonly')
      const req = tx.objectStore(BINDINGS_STORE).get(documentId)
      req.onsuccess = () => resolve(req.result as FileBindingRecord | undefined)
      req.onerror = () => reject(req.error ?? new Error('file binding read failed'))
    })
    return row ?? null
  } catch {
    return null
  }
}

export async function clearFileBinding(documentId: string): Promise<void> {
  try {
    const db = await openDb()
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
  return {
    documentId,
    handle,
    displayName,
    lastFileSaveAt: null,
    packPolicy,
    createdAt: Date.now(),
  }
}
