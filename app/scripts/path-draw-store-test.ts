/**
 * Path draw store — session arm/cancel and placement arm hook.
 * Run: npx vite-node scripts/path-draw-store-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import { beginPlacementGhost } from '../src/lib/document/domains/placementStore'
import {
  beginPathDrawSession,
  cancelPathDrawSession,
  clearPathDrawState,
  drawMode,
  pathDrawSession,
} from '../src/lib/document/domains/pathDrawStore'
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
    await workspaceLoadedPackage(createBlankProgram({ title: 'Path draw test', durationSec: 180 })),
    { checkpointLabel: false },
  )

  updateProgram(
    (doc) => ({
      ...doc,
      events: [
        {
          id: 'e1',
          kind: 'element',
          label: '2A',
          time: { startSec: 10, durationSec: 1.6 },
          element: { code: '2A', type: 'jump' },
          entry: { pos: { x: 0.2, y: 0.5 } },
        },
      ],
    }),
    { recordHistory: false },
  )

  beginPathDrawSession('e1')
  check('draw mode armed', get(drawMode) === true)
  check('path session started', get(pathDrawSession)?.eventId === 'e1')

  beginPlacementGhost({ code: '2A', mode: 'jump' })
  check('placement arm cancels draw mode', get(drawMode) === false)
  check('placement arm clears path session', get(pathDrawSession) === null)

  beginPathDrawSession('e1')
  cancelPathDrawSession()
  check('cancel clears draw mode', get(drawMode) === false)
  check('cancel clears path session', get(pathDrawSession) === null)

  beginPathDrawSession('e1')
  clearPathDrawState()
  check('clearPathDrawState drops UI only', get(pathDrawSession) === null)
  check('program still loaded', get(program)?.events.length === 1)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: path-draw-store-test passed')
}

void main()
