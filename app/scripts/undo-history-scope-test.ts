/**
 * discardProgramRecovery() must not wipe the undo/redo stack for a document other than the one
 * actually open — its own doc comment says "scoped per documentId when provided", but the
 * resetProgramHistory() call inside it used to fire unconditionally regardless of which
 * documentId was passed. Currently unreachable in the shipped UI (the library screen and the
 * editor are mutually exclusive), but it's the same leak shape as the athlete-identity bugs
 * fixed earlier this session, found while auditing undo/redo for it. This proves the fix without
 * depending on that UI exclusivity holding forever.
 *
 * Run: npx vite-node scripts/undo-history-scope-test.ts
 */

import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { get } from 'svelte/store'
import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  _resetRecoveryCacheForTests,
  discardProgramRecovery,
  setActiveDocumentId,
} from '../src/lib/document/storage/recoveryCache'
import { canUndo, pushProgramHistory, resetProgramHistory } from '../src/lib/studio/programHistory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  _resetRecoveryCacheForTests()
  resetProgramHistory()

  const active = createBlankProgram({ title: 'Active editor doc' })
  const unrelated = createBlankProgram({ title: 'Unrelated library row' })

  setActiveDocumentId(active.documentId!)
  pushProgramHistory(active)
  check('undo history has an entry before any discard', get(canUndo) === true)

  // Simulate "remove an unrelated program from the library" while a different document is the
  // one actually open (activeDocumentId still points at `active`).
  await discardProgramRecovery(unrelated.documentId)
  check(
    "discarding an unrelated document's recovery leaves the open document's undo history intact",
    get(canUndo) === true,
  )

  // Discarding the document that IS actually active/open must still clear history — this is the
  // legitimate "clear program and discard recovery" case.
  await discardProgramRecovery(active.documentId!)
  check(
    "discarding the actually-active document's recovery does clear its undo history",
    get(canUndo) === false,
  )

  _resetRecoveryCacheForTests()
  resetProgramHistory()

  if (failed) {
    console.error(`[ERROR]: ${failed} undo-history-scope test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: undo-history-scope tests passed')
}

main()
