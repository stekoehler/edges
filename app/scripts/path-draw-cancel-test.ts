/**
 * Path draw cancel restores all touched events (multi-owner succession).
 * Run: npx vite-node scripts/path-draw-cancel-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, updateProgram } from '../src/lib/document/core'
import {
  beginPathDrawSession,
  cancelPathDrawSession,
  draftPathDrawPoint,
  pathDrawSession,
} from '../src/lib/document/domains/pathDrawStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function step(id: string, start: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: 1 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step_turn' },
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Path draw cancel test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  updateProgram((doc) => ({
    ...doc,
    events: [step('tw', 40, 0, 0), step('ch', 43, 5, 0), step('mo', 46, 10, 0)],
  }))

  beginPathDrawSession('tw')
  assert('path draw session started', get(pathDrawSession) != null)

  draftPathDrawPoint({ x: 5, y: 0 })
  draftPathDrawPoint({ x: 10, y: 0 })
  cancelPathDrawSession()

  const doc = get(program)!
  const afterTw = doc.events.find((e) => e.id === 'tw')!
  const afterCh = doc.events.find((e) => e.id === 'ch')!
  const afterMo = doc.events.find((e) => e.id === 'mo')!

  assert('cancel clears Tw path', !afterTw.pathCurve?.segments?.length)
  assert('cancel clears Ch path', !afterCh.pathCurve?.segments?.length)
  assert('cancel clears Mo path', !afterMo.pathCurve?.segments?.length)
  assert('path draw session ended', get(pathDrawSession) == null)

  if (failed) {
    console.error(`[ERROR]: ${failed} path draw cancel test(s) failed`)
    process.exit(1)
  }

  console.log('[OK]: path draw cancel tests passed')
}

main()
