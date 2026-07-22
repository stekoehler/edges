/**
 * Clipboard store — copy/paste round-trip on program events.
 * Run: npx vite-node scripts/clipboard-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage } from '../src/lib/document/core'
import {
  copyEvent,
  duplicateEvent,
  eventClipboard,
  pasteEvent,
} from '../src/lib/document/domains/clipboardStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { repairPathLegs } from '../src/lib/studio/pathDraw'
import { program, selectedId, updateProgram } from '../src/lib/store'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Clipboard test', durationSec: 180 })),
    { checkpointLabel: false },
  )

  updateProgram((doc) => ({
    ...doc,
    events: repairPathLegs([
      {
        id: 'e1',
        kind: 'element',
        label: '2A',
        time: { startSec: 10, durationSec: 1.6 },
        entry: { pos: { x: 0, y: 0 } },
        exit: { pos: { x: 2, y: 1 } },
        element: { code: '2A', type: 'jump' },
      },
    ]),
  }))

  copyEvent('e1')
  check('clipboard populated', get(eventClipboard)?.id === 'e1')

  const pastedId = pasteEvent({ x: 3, y: 2 }, 20)
  const events = get(program)?.events ?? []
  check('paste creates new event', events.length === 2)
  check('paste returns new id', pastedId != null && pastedId !== 'e1')
  check('paste selects new event', get(selectedId) === pastedId)

  const dupId = duplicateEvent('e1')
  check('duplicate adds third event', (get(program)?.events.length ?? 0) === 3)
  check('duplicate new id', dupId != null && dupId !== 'e1')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: clipboard-store-test passed')
}

void main()
