/**
 * A boards note written by Rinkside while Studio has the same program open in another tab must
 * survive Studio's next autosave — Studio's own copy has never heard of the note.
 * Run: npx vite-node scripts/boards-notes-two-tabs-test.ts
 */
import './testSupport/localStoragePolyfill.mjs'
import './testSupport/idbPolyfill.mjs'
import { get } from 'svelte/store'

import { setPackage, updateProgram } from '../src/lib/document/core'
import { appendBoardsNote } from '../src/lib/document/domains/boardsNotesControl'
import { BOARDS_NOTE_ROLE_GENERAL } from '../src/lib/document/read'
import {
  _resetRecoveryCacheForTests,
  appendAnnotationToWorkspace,
  flushPendingWorkspaceAutosave,
  initDocumentAutosave,
  loadWorkspaceSnapshot,
  markWorkspaceFileSynced,
} from '../src/lib/document/storage/recoveryCache'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program, undo } from '../src/lib/store'
import type { Annotation, ProgramDocument } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

const note = (id: string, body: string): Annotation => ({
  id,
  role: BOARDS_NOTE_ROLE_GENERAL,
  body,
  anchor: {},
})
const bodies = (doc: ProgramDocument | null | undefined) => (doc?.annotations ?? []).map((a) => a.body)
const rename = (title: string, recordHistory = false) =>
  updateProgram((d) => ({ ...d, meta: { ...d.meta, title } }), { recordHistory })

async function main() {
  _resetRecoveryCacheForTests()
  const base = createBlankProgram({ title: 'Two tabs' })
  const id = base.documentId!
  setPackage(await workspaceLoadedPackage(base), { checkpointLabel: false })
  const stop = initDocumentAutosave(program, () => null, () => undefined, () => undefined)
  await flushPendingWorkspaceAutosave()

  rename('Before the note', true)
  // The other tab: writes to shared storage only, never to this tab's copy.
  await appendAnnotationToWorkspace(id, note('n1', 'Entry felt tight'), base)
  rename('After the note')
  await flushPendingWorkspaceAutosave()

  const row = await loadWorkspaceSnapshot(id)
  check('Studio autosave keeps the note', bodies(row?.program).join() === 'Entry felt tight')
  check('and its own edit', row?.program.meta?.title === 'After the note')
  check('the note shows up in Studio, so it reaches the file too', bodies(get(program)).join() === 'Entry felt tight')

  undo()
  check('undoing an earlier edit does not remove the note', bodies(get(program)).join() === 'Entry felt tight')

  updateProgram((d) => ({ ...d, annotations: [] }), { recordHistory: false })
  await flushPendingWorkspaceAutosave()
  rename('Deleted for good')
  await flushPendingWorkspaceAutosave()
  check('a note deleted in Studio stays deleted', bodies((await loadWorkspaceSnapshot(id))?.program).length === 0)

  // A file save finishing at the same moment only updates the bookkeeping.
  await Promise.all([
    appendAnnotationToWorkspace(id, note('n2', 'Second'), base),
    markWorkspaceFileSynced(id, Date.now()),
    appendAnnotationToWorkspace(id, note('n3', 'Third'), base),
  ])
  check('notes written during a file save all stay', bodies((await loadWorkspaceSnapshot(id))?.program).join() === 'Second,Third')
  stop()

  // Two devices start from the same program and each add a note.
  const ids: string[] = []
  for (let i = 0; i < 2; i++) {
    setPackage(await workspaceLoadedPackage(base), { checkpointLabel: false })
    ids.push(await appendBoardsNote({ kind: 'general', body: `Device ${i}` }))
  }
  check('notes from separate copies never share an id', ids[0] !== ids[1])

  if (failed) {
    console.error(`[ERROR]: ${failed} two-tab notes check(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: boards-notes-two-tabs-test passed')
}

void main()
