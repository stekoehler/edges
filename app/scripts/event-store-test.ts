/**
 * Event store — update/delete and clear program/ice.
 * Run: npx vite-node scripts/event-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import { addAnnotation } from '../src/lib/document/domains/annotationStore'
import {
  clearProgram,
  deleteEvent,
  resizeEventTime,
  updateEvent,
} from '../src/lib/document/domains/eventStore'
import {
  movementSelect,
  selectedAnnotationId,
  shiftExtendMovementSelection,
} from '../src/lib/document/domains/selectionStore'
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
      createBlankProgram({ title: 'Event store test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  updateProgram((doc) => ({
    ...doc,
    events: [
      {
        id: 'e1',
        kind: 'element',
        label: '2A',
        time: { startSec: 10, durationSec: 1.6 },
        element: { code: '2A', type: 'jump' },
      },
      {
        id: 'e2',
        kind: 'element',
        label: '3Lz',
        time: { startSec: 30, durationSec: 1.6 },
        element: { code: '3Lz', type: 'jump' },
      },
    ],
  }))

  shiftExtendMovementSelection('e1', null)
  shiftExtendMovementSelection('e2', 'e1')
  check('multi-select armed', movementSelect.ids.length === 2)

  updateEvent('e1', { label: '2A+' })
  check('updateEvent patches label', get(program)?.events[0]?.label === '2A+')

  const resizedEnd = resizeEventTime('e1', 'end', 12.5, { silent: true })
  check('resizeEventTime end edge', resizedEnd)
  const afterEnd = get(program)?.events.find((e) => e.id === 'e1')
  check('end resize sets durationSec', afterEnd?.time.durationSec === 2.5)
  check('end resize keeps start', afterEnd?.time.startSec === 10)

  const resizedStart = resizeEventTime('e1', 'start', 11, { silent: true })
  check('resizeEventTime start edge', resizedStart)
  const afterStart = get(program)?.events.find((e) => e.id === 'e1')
  check('start resize moves start', afterStart?.time.startSec === 11)
  check('start resize preserves end', afterStart?.time.durationSec === 1.5)

  deleteEvent('e1')
  check('deleteEvent removes event', !get(program)?.events.some((e) => e.id === 'e1'))

  const annotationId = addAnnotation({ body: 'Test note', atSec: 5, endSec: 8 })
  check('annotation seeded', (get(program)?.annotations?.length ?? 0) === 1)
  selectedAnnotationId.set(annotationId)

  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, notes: 'Handoff context for receiving coach.' },
  }))
  check('notes seeded', get(program)?.meta?.notes === 'Handoff context for receiving coach.')

  clearProgram()
  check('clearProgram clears annotations', (get(program)?.annotations ?? []).length === 0)
  check('clearProgram resets title', get(program)?.meta?.title === 'Untitled program')
  check('clearProgram clears notes', get(program)?.meta?.notes === undefined)
  check('clearProgram clears movement multi-select', movementSelect.ids.length === 0)
  check(
    'clearProgram clears selectedAnnotationId (no dangling reference to a deleted annotation)',
    get(selectedAnnotationId) === null,
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: event-store-test passed')
}

void main()
