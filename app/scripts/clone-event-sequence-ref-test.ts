/**
 * cloneEventAt must strip BOTH stepSequenceRef and choreoSequenceRef — duplicating or
 * pasting a choreo-move that's linked into a ChSq container must not silently get absorbed
 * into that container (or, cross-document, into an unrelated container sharing the same id).
 * Run: npx vite-node scripts/clone-event-sequence-ref-test.ts
 */

import { get } from 'svelte/store'
import { CHSQ_CODE } from '../src/lib/engine/choreoSequence'
import { setPackage } from '../src/lib/document/core'
import { duplicateEvent } from '../src/lib/document/domains/clipboardStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program, updateProgram } from '../src/lib/store'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function choreoMove(id: string, startSec: number, ref: string): ProgramEvent {
  return {
    id,
    kind: 'choreo',
    label: 'Lunge',
    expressionId: 'choreo.lunge',
    time: { startSec, durationSec: 2.5 },
    choreoSequenceRef: ref,
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Clone ref test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  updateProgram((doc) => ({
    ...doc,
    events: [
      {
        id: 'cq1',
        kind: 'element',
        label: CHSQ_CODE,
        time: { startSec: 10, durationSec: 6.5 },
        element: { code: CHSQ_CODE, type: 'choreo_sequence', plannedBaseValue: 3 },
      },
      choreoMove('m1', 10, 'cq1'),
      choreoMove('m2', 14, 'cq1'),
    ],
  }))

  const before = get(program)?.events.filter((e) => e.choreoSequenceRef === 'cq1') ?? []
  check('two moves linked to cq1 before duplicate', before.length === 2)

  const dupId = duplicateEvent('m1')
  check('duplicate returns a new id', dupId != null && dupId !== 'm1')

  const events = get(program)?.events ?? []
  const dup = events.find((e) => e.id === dupId)
  check('duplicate exists', dup != null)
  check('duplicate has no choreoSequenceRef', dup?.choreoSequenceRef === undefined)

  const linkedAfter = events.filter((e) => e.choreoSequenceRef === 'cq1')
  check(
    'cq1 still has exactly its original two moves (duplicate not absorbed)',
    linkedAfter.length === 2 && linkedAfter.every((e) => e.id === 'm1' || e.id === 'm2'),
  )

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: clone-event-sequence-ref-test passed')
}

void main()
