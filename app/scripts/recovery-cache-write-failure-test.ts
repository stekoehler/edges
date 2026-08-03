/**
 * Recovery-cache write-failure paths — proves the version-checkpoint retry actually fires and
 * that a workspace-sync failure after a successful file write doesn't throw or corrupt state.
 * Regression for the silent-swallow bugs found while auditing the save/autosave path for the
 * same failure-mode class as the athlete-identity leaks fixed earlier this session.
 *
 * Run: npx vite-node scripts/recovery-cache-write-failure-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  _resetRecoveryCacheForTests,
  _setTestVersionWriteFailures,
  _setTestWorkspaceSyncFailures,
  checkpointVersion,
  listProgramVersions,
  loadWorkspaceSnapshot,
  markWorkspaceFileSynced,
  scheduleVersionAutosave,
  scheduleWorkingAutosave,
  flushPendingWorkspaceAutosave,
  VERSION_DEBOUNCE_MS,
} from '../src/lib/document/storage/recoveryCache'
import { _setTestFileBindings, createFileBinding } from '../src/lib/document/storage/fileBindings'
import { _setTestFsaaAvailable, createInMemoryFileHandle } from '../src/lib/document/storage/nativeFile'
import { flushFileWriteForTest } from '../src/lib/document/storage/orchestratedAutosave'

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
  // 1. checkpointVersion: a single transient failure is retried and the checkpoint still lands.
  _resetRecoveryCacheForTests()
  const programA = createBlankProgram({ title: 'Checkpoint retry test' })
  const idA = programA.documentId!
  _setTestVersionWriteFailures(1)
  await checkpointVersion(programA, 'Before open')
  const versionsA = await listProgramVersions(idA)
  check('checkpointVersion retries once and persists after a single failure', versionsA.length === 1)

  // 2. checkpointVersion: both the initial attempt and the retry fail — must not throw, and the
  // checkpoint is genuinely not persisted (no phantom entry).
  _resetRecoveryCacheForTests()
  const programB = createBlankProgram({ title: 'Checkpoint double-failure test' })
  const idB = programB.documentId!
  _setTestVersionWriteFailures(2)
  let threw = false
  try {
    await checkpointVersion(programB, 'Before open')
  } catch {
    threw = true
  }
  check('checkpointVersion never throws even when the retry also fails', !threw)
  const versionsB = await listProgramVersions(idB)
  check('checkpointVersion with 2 failures leaves no version record', versionsB.length === 0)

  // 3. scheduleVersionAutosave / flushVersion: a failed debounced flush is retried on the next
  // tick (this is the bug — pendingVersion was re-queued but the timer was never restarted, so
  // it silently sat dead until an unrelated edit happened to schedule another autosave).
  _resetRecoveryCacheForTests()
  const programC = createBlankProgram({ title: 'Debounced retry test' })
  const idC = programC.documentId!
  _setTestVersionWriteFailures(1)
  scheduleVersionAutosave(programC, 'Auto-save')
  await sleep(VERSION_DEBOUNCE_MS + 200)
  const versionsCAfterFailure = await listProgramVersions(idC)
  check(
    'first debounced flush fails as expected (no version yet)',
    versionsCAfterFailure.length === 0,
  )
  await sleep(VERSION_DEBOUNCE_MS + 200)
  const versionsCAfterRetry = await listProgramVersions(idC)
  check(
    'the retry timer actually restarts and persists the version on its own, with no further edits',
    versionsCAfterRetry.length === 1,
  )

  // 4. markWorkspaceFileSynced failure: must not throw uncaught, and must not silently pretend
  // to have cleared the dirty flag.
  _resetRecoveryCacheForTests()
  const programD = createBlankProgram({ title: 'Workspace sync failure test' })
  const idD = programD.documentId!
  scheduleWorkingAutosave(programD)
  await flushPendingWorkspaceAutosave()
  const beforeSync = await loadWorkspaceSnapshot(idD)
  check('workspace snapshot exists and starts dirty', beforeSync?.dirty === true)

  _setTestWorkspaceSyncFailures(1)
  let syncThrew = false
  try {
    await markWorkspaceFileSynced(idD, Date.now())
  } catch {
    syncThrew = true
  }
  check('markWorkspaceFileSynced failure propagates to its caller (not swallowed internally)', syncThrew)
  const afterFailedSync = await loadWorkspaceSnapshot(idD)
  check(
    'a failed sync leaves dirty=true rather than silently clearing it',
    afterFailedSync?.dirty === true,
  )

  await markWorkspaceFileSynced(idD, Date.now())
  const afterSuccessfulSync = await loadWorkspaceSnapshot(idD)
  check('a subsequent successful sync does clear dirty', afterSuccessfulSync?.dirty === false)

  // 5. orchestratedAutosave's real flush path: file write succeeds, workspace-sync fails. Must
  // not throw uncaught, and — this is the actual bug — the failure must be surfaced (logged),
  // not silently absorbed by the single try/catch that was written assuming only the write
  // itself could fail.
  _resetRecoveryCacheForTests()
  _setTestFsaaAvailable(true)
  const programE = createBlankProgram({ title: 'Flush-path sync failure test' })
  const idE = programE.documentId!
  const handle = createInMemoryFileHandle('flush-test.edges', new Uint8Array())
  const bindings = new Map()
  bindings.set(idE, createFileBinding(idE, handle, 'flush-test.edges'))
  _setTestFileBindings(bindings)

  _setTestWorkspaceSyncFailures(1)
  const originalConsoleError = console.error
  const loggedMessages: unknown[][] = []
  console.error = (...args: unknown[]) => {
    loggedMessages.push(args)
  }
  let flushThrew = false
  try {
    await flushFileWriteForTest(
      programE,
      () => null,
      () => undefined,
      async () => new Uint8Array(),
      async () => ({ savedAt: Date.now() }),
    )
  } catch {
    flushThrew = true
  } finally {
    console.error = originalConsoleError
  }
  check('a sync-only failure in the real flush path never throws uncaught', !flushThrew)
  check(
    'a sync-only failure in the real flush path is logged, not silently absorbed',
    loggedMessages.some((args) => String(args[0]).includes('workspace dirty-flag sync failed')),
  )

  _resetRecoveryCacheForTests()
  _setTestFileBindings(null)
  _setTestFsaaAvailable(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} recovery-cache-write-failure test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: recovery-cache-write-failure tests passed')
}

main()
