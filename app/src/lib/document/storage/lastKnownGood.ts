/** Last-known-good durable file bytes per documentId — crash recovery for writes. */

import { openEdgesStudioDb } from './recoveryCache'

const LKG_STORE = 'lastKnownGood'

let _testLkgStore: Map<string, Uint8Array> | null = null

/** Test-only — in-memory LKG instead of IndexedDB. */
export function _setTestLastKnownGoodStore(store: Map<string, Uint8Array> | null): void {
  _testLkgStore = store
}

// Shares recoveryCache.ts's single `edges-studio` connection (with its timeout +
// onversionchange handling) rather than opening a second, uncoordinated one to the same
// database — two independent openers is exactly what let a stale connection wedge the queue.
function openDb(): Promise<IDBDatabase> {
  return openEdgesStudioDb()
}

export interface LastKnownGoodRecord {
  documentId: string
  bytes: ArrayBuffer
  savedAt: number
}

export async function saveLastKnownGood(documentId: string, bytes: Uint8Array): Promise<void> {
  if (_testLkgStore) {
    _testLkgStore.set(documentId, new Uint8Array(bytes))
    return
  }
  const db = await openDb()
  const record: LastKnownGoodRecord = {
    documentId,
    bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    savedAt: Date.now(),
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(LKG_STORE, 'readwrite')
    tx.objectStore(LKG_STORE).put(record, documentId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('lastKnownGood write failed'))
  })
}

export async function loadLastKnownGood(documentId: string): Promise<Uint8Array | null> {
  if (_testLkgStore) {
    const bytes = _testLkgStore.get(documentId)
    return bytes ? new Uint8Array(bytes) : null
  }
  try {
    const db = await openDb()
    const row = await new Promise<LastKnownGoodRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(LKG_STORE, 'readonly')
      const req = tx.objectStore(LKG_STORE).get(documentId)
      req.onsuccess = () => resolve(req.result as LastKnownGoodRecord | undefined)
      req.onerror = () => reject(req.error ?? new Error('lastKnownGood read failed'))
    })
    return row?.bytes ? new Uint8Array(row.bytes) : null
  } catch {
    return null
  }
}

/** @deprecated The db connection is now recoveryCache.ts's — reset via
 * `_resetRecoveryCacheForTests()` there. This only clears the LKG test store. */
export function _resetLastKnownGoodDbForTests(): void {
  _testLkgStore = null
}

/** Restore last-known-good bytes to the bound file after a failed write. */
export async function restoreLastKnownGoodToFile(
  documentId: string,
  handle: FileSystemFileHandle,
): Promise<boolean> {
  const lkg = await loadLastKnownGood(documentId)
  if (!lkg?.length) return false
  const { writePackageAtomically } = await import('./nativeFile')
  await writePackageAtomically(handle, lkg)
  return true
}
