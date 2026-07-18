import { analyzeEventTimelinePlacement } from '../src/lib/studio/pathTimeConflict'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function jump(id: string, start: number, x: number, y: number, dur = 1.6): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'jump' },
  }
}

function turn(id: string, start: number, x: number, y: number, ref: string, dur = 1): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: dur },
    stepSequenceRef: ref,
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step_turn' },
  }
}

// Path leg into Ro — dragging target earlier must not be blocked by glide clip overlap.
const prev = jump('prev', 0, -5, 0)
const ro = turn('ro', 45, 5, 0, 'sq1')
prev.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: -5, y: 0 }, p1: { x: 0, y: 2 }, p2: { x: 3, y: 2 }, p3: { x: 5, y: 0 } },
  ],
}
const events = [prev, ro]
const earlier = analyzeEventTimelinePlacement(events, 'ro', 44, 1, 5.5)
const blockedEarlier = earlier.filter((i) => i.severity === 'block')
assert('path target may move left into approach glide', blockedEarlier.length === 0)

const later = analyzeEventTimelinePlacement(events, 'ro', 46, 1, 5.5)
assert('path target may still move right', later.filter((i) => i.severity === 'block').length === 0)

// StSq shell shares time with linked turns — not an overlap block.
const shell: ProgramEvent = {
  id: 'sq1',
  kind: 'element',
  label: 'StSqB',
  time: { startSec: 45, durationSec: 4 },
  element: { code: 'StSqB', type: 'step_sequence' },
}
const tw = turn('tw', 46, 6, 0, 'sq1')
const withShell = [shell, prev, ro, tw]
const moveTw = analyzeEventTimelinePlacement(withShell, 'tw', 45.5, 1, 5.5)
const shellOverlap = moveTw.filter(
  (i) => i.category === 'overlap' && i.message.includes('StSq'),
)
assert('linked turn ignores StSq shell overlap', shellOverlap.length === 0)

if (failed) {
  console.error(`[ERROR]: ${failed} path time conflict test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path time conflict tests passed')
