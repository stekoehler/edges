/**
 * A `.edges` handed to Studio by another page on this origin — the `/open` receive surface, or a
 * file dropped on the landing page.
 *
 * Why storage rather than a URL: a program is kilobytes of zip, which no URL can carry sanely, and
 * — the part that matters — nothing here ever reaches a server. The bytes cross from one page to
 * the next entirely inside the browser. This module is on the receive path and must stay free of
 * any network call; `receive-no-egress-test.ts` enforces that.
 *
 * Shares recoveryCache.ts's single `edges-studio` connection rather than opening a second one.
 */

import { openEdgesStudioDb } from './recoveryCache'

const STORE = 'incoming'
const KEY = 'pending'

/**
 * How long a stashed program stays collectable.
 *
 * It exists only to survive one navigation. Anything older is a program the coach abandoned — a
 * tab closed, a drop thought better of — and opening it minutes or days later would be surprising.
 * Bounded lifetime also means an unclaimed program is not left sitting in browser storage.
 */
const MAX_AGE_MS = 60 * 60 * 1000

export interface IncomingProgram {
  bytes: Uint8Array
  name: string
  stashedAt: number
}

let _testIncoming: IncomingProgram | null | undefined = undefined

/** Test-only — bypass IndexedDB. `undefined` restores real storage. */
export function _setTestIncomingProgram(record: IncomingProgram | null | undefined): void {
  _testIncoming = record
}

/** Hold a received program for the page we are about to navigate to. */
export async function stashIncomingProgram(bytes: Uint8Array, name: string): Promise<void> {
  const record: IncomingProgram = { bytes, name, stashedAt: Date.now() }
  if (_testIncoming !== undefined) {
    _testIncoming = record
    return
  }
  const db = await openEdgesStudioDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(record, KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('incoming program write failed'))
  })
}

/**
 * Collect the stashed program, if there is one. **Consumes it.**
 *
 * The read and the delete share one transaction deliberately. Doing them separately leaves a
 * window where a reload re-opens a program the coach already dealt with — the receive equivalent
 * of the double-open the desktop pending-open queue had.
 */
export async function takeIncomingProgram(): Promise<IncomingProgram | null> {
  if (_testIncoming !== undefined) {
    const record = _testIncoming
    _testIncoming = null
    return record && Date.now() - record.stashedAt <= MAX_AGE_MS ? record : null
  }

  try {
    const db = await openEdgesStudioDb()
    return await new Promise<IncomingProgram | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      const req = store.get(KEY)
      req.onsuccess = () => {
        const record = req.result as IncomingProgram | undefined
        // Delete unconditionally: a record too old to open is also a record to clear out.
        if (record) store.delete(KEY)
        resolve(record && Date.now() - record.stashedAt <= MAX_AGE_MS ? record : null)
      }
      req.onerror = () => reject(req.error ?? new Error('incoming program read failed'))
    })
  } catch {
    // A program we cannot collect must never block boot — the coach lands in the library with a
    // working app and can open the file herself.
    return null
  }
}
