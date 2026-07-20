/** Path draw cancel restores all touched events (multi-owner succession). */

import { get } from 'svelte/store'
import {
  beginPathDrawSession,
  cancelPathDrawSession,
  draftPathDrawPoint,
  pathDrawSession,
  program,
} from '../src/lib/store'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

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

const tw = step('tw', 40, 0, 0)
const ch = step('ch', 43, 5, 0)
const mo = step('mo', 46, 10, 0)

const baseDoc: ProgramDocument = {
  formatVersion: '1',
  events: [tw, ch, mo],
}

program.set(structuredClone(baseDoc))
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
