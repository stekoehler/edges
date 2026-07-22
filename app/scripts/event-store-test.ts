/**
 * Event store — update/delete and clear program/ice.
 * Run: npx vite-node scripts/event-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import {
  clearProgram,
  deleteEvent,
  updateEvent,
} from '../src/lib/document/domains/eventStore'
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
    ],
  }))

  updateEvent('e1', { label: '2A+' })
  check('updateEvent patches label', get(program)?.events[0]?.label === '2A+')

  deleteEvent('e1')
  check('deleteEvent removes event', (get(program)?.events.length ?? 0) === 0)

  clearProgram()
  check('clearProgram resets title', get(program)?.meta?.title === 'Untitled program')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: event-store-test passed')
}

void main()
