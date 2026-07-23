/**
 * Note create dialog — draft-first, no ghost clips on cancel.
 * Run: npx vite-node scripts/note-create-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import {
  annotationCreateDialog,
  closeNoteCreateDialog,
  commitNoteCreateDialog,
  openNoteCreateDialog,
} from '../src/lib/document/domains/annotationUiStore'
import { ANNOTATION_DEFAULT_SPAN_SEC } from '../src/lib/studio/annotations'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Note create test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  openNoteCreateDialog({ clientX: 100, clientY: 100 })
  check('dialog open', get(annotationCreateDialog) != null)
  check('no annotation yet', (get(program)?.annotations ?? []).length === 0)

  closeNoteCreateDialog()
  check('dialog closed', get(annotationCreateDialog) === null)
  check('cancel leaves zero annotations', (get(program)?.annotations ?? []).length === 0)

  openNoteCreateDialog({ clientX: 100, clientY: 100 })
  const draft = get(annotationCreateDialog)
  check('draft has default span', draft != null && draft.endSec - draft.startSec === ANNOTATION_DEFAULT_SPAN_SEC)

  if (draft) {
    commitNoteCreateDialog({
      startSec: draft.startSec,
      endSec: draft.endSec,
      body: 'Test cue',
    })
  }
  const ann = get(program)?.annotations?.[0]
  check('one annotation after add', (get(program)?.annotations ?? []).length === 1)
  check('body saved', ann?.body === 'Test cue')
  check(
    'duration ~3s',
    ann?.anchor.durationSec != null &&
      Math.abs(ann.anchor.durationSec - ANNOTATION_DEFAULT_SPAN_SEC) < 0.01,
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: note-create-test passed')
}

void main()
