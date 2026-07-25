/**
 * Studio session — undo/redo clears path draw + selection (P1-1, P1-2).
 * Run: npx vite-node scripts/studio-session-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import {
  beginPathDrawSession,
  drawMode,
  pathDrawSession,
} from '../src/lib/document/domains/pathDrawStore'
import { beginPlacementGhost, placementGhost } from '../src/lib/document/domains/placementStore'
import {
  movementSelect,
  selectedAnnotationId,
  selectedId,
  shiftExtendMovementSelection,
} from '../src/lib/document/domains/selectionStore'
import { undo } from '../src/lib/document/studioSession'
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
      createBlankProgram({ title: 'Studio session test', durationSec: 180 }),
    ),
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
  updateProgram(
    (doc) => ({
      ...doc,
      events: doc.events.map((e) =>
        e.id === 'e1'
          ? {
              ...e,
              pathCurve: {
                kind: 'bezier' as const,
                points: [{ pos: { x: 0.2, y: 0.5 }, handleOut: { x: 0, y: 0 } }],
              },
            }
          : e,
      ),
    }),
    { recordHistory: false },
  )
  check('draft path written during draw', !!get(program)?.events[0]?.pathCurve)

  undo()
  check('undo cancels path draw session', get(pathDrawSession) === null)
  check('undo clears draw mode', get(drawMode) === false)
  check('undo restores pre-draw path via cancel', !get(program)?.events[0]?.pathCurve)

  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'After draw test' },
  }))
  selectedId.set('e1')
  shiftExtendMovementSelection('e1', null)
  selectedAnnotationId.set('ann-ghost')

  undo()
  check('undo clears selectedId', get(selectedId) === null)
  check('undo clears movement multi-select', movementSelect.ids.length === 0)
  check('undo clears selectedAnnotationId', get(selectedAnnotationId) === null)
  check('undo restores title', get(program)?.meta?.title === 'Studio session test')

  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'Before placement ghost' },
  }))
  beginPlacementGhost({ code: '2A', mode: 'jump' })
  check('placement ghost armed', get(placementGhost) != null)

  undo()
  check('undo clears placement ghost', get(placementGhost) === null)
  check('undo restores title after ghost', get(program)?.meta?.title === 'Studio session test')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: studio-session-test passed')
}

void main()
