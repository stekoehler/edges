/**
 * Rinkside must never write back to the shared recovery-cache workspace row (or, by the same
 * path, the bound file on disk) — it's read-only by design (R4) and never produces new content.
 * initRinksideSessionPersistence() used to wire documentStorage.initAutosave() anyway, which
 * meant opening Rinkside on a document a coach is actively editing in Studio (same origin, same
 * IndexedDB) could echo-write the stale snapshot Rinkside just loaded back over Studio's newer
 * edit — silently, including to the bound file. Found while auditing the Rinkside surface for
 * the same silent-overwrite class already fixed elsewhere this session.
 *
 * Run: npx vite-node scripts/rinkside-no-writeback-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'

// initRinksideSessionPersistence() only needs addEventListener/removeEventListener — no real DOM
// interaction happens in this test, so a minimal no-op stub is enough (vite-node has no document/
// window at all otherwise).
const noopListener = { addEventListener: () => {}, removeEventListener: () => {} }
if (typeof globalThis.document === 'undefined') {
  ;(globalThis as { document?: unknown }).document = { ...noopListener, visibilityState: 'visible' }
}
if (typeof globalThis.window === 'undefined') {
  ;(globalThis as { window?: unknown }).window = noopListener
}

import { get } from 'svelte/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  _resetRecoveryCacheForTests,
  flushPendingWorkspaceAutosave,
  loadWorkspaceSnapshot,
  scheduleWorkingAutosave,
  WORKING_DEBOUNCE_MS,
} from '../src/lib/document/storage/recoveryCache'
import { program } from '../src/lib/store'
import { initRinksideSessionPersistence } from '../src/rinkside/rinksideSession'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function main() {
  _resetRecoveryCacheForTests()

  const shared = createBlankProgram({ title: 'Studio doc, actively edited' })
  const id = shared.documentId!

  // Simulate Studio's own most recent save for this document.
  scheduleWorkingAutosave(shared)
  await flushPendingWorkspaceAutosave()
  const studioSnapshot = await loadWorkspaceSnapshot(id)
  check('Studio snapshot exists before Rinkside opens', studioSnapshot != null)
  const studioSavedAt = studioSnapshot!.savedAt

  // Rinkside "opens" the same document (same store instance in this test, standing in for the
  // same IndexedDB across two tabs/devices) and wires its session persistence.
  const stopRinkside = initRinksideSessionPersistence()
  program.set(structuredClone(shared))

  // Give the old (buggy) write-back debounce window a chance to fire if it still existed.
  await sleep(WORKING_DEBOUNCE_MS + 200)

  const afterRinksideOpen = await loadWorkspaceSnapshot(id)
  check(
    'Rinkside opening the document does not touch the workspace snapshot at all',
    afterRinksideOpen!.savedAt === studioSavedAt,
  )

  stopRinkside()
  _resetRecoveryCacheForTests()
  program.set(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} rinkside-no-writeback test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: rinkside-no-writeback tests passed')
}

main()
