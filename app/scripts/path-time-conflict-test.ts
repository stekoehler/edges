import { analyzeEventTimelinePlacement, pathClipTimeStressed } from '../src/lib/studio/pathTimeConflict'
import { pathConnectorClips } from '../src/lib/studio/pathTimeline'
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

function theatrical(id: string, start: number, dur = 3): ProgramEvent {
  return {
    id,
    kind: 'theatrical',
    label: 'Custom moment',
    time: { startSec: start, durationSec: dur },
    beat: { intent: 'custom.moment' },
    entry: { pos: { x: 0, y: 0 } },
    exit: { pos: { x: 0, y: 0 } },
  }
}

// Multi-track: expression may overlap a jump in time (different lanes).
const jump2t = jump('2t', 19.2, 2, 0)
const moment = theatrical('moment', 20.5, 3)
const crossLane = analyzeEventTimelinePlacement([jump2t, moment], 'moment', 19.8, 3, 5.5)
const crossBlocked = crossLane.filter((i) => i.category === 'overlap')
assert('theatrical may overlap element in time', crossBlocked.length === 0)

// Same lane: two jumps still conflict.
const jumpA = jump('a', 10, 0, 0)
const jumpB = jump('b', 10.5, 1, 0)
const sameLane = analyzeEventTimelinePlacement([jumpA, jumpB], 'b', 10.2, 1.6, 5.5)
assert('same-lane element overlap still blocks', sameLane.some((i) => i.category === 'overlap'))

// Cross-lane: theatrical between jumps must not emit gap warning on jump lane.
const jump1 = jump('j1', 10, 0, 0)
const jump2 = jump('j2', 20, 2, 0)
const momentBetween = theatrical('moment', 11, 3)
const crossGap = analyzeEventTimelinePlacement([jump1, momentBetween, jump2], 'j2', 14, 1.6, 5.5)
const falseGap = crossGap.filter((i) => i.category === 'gap' && i.message.includes('moment'))
assert('cross-lane gap ignores theatrical between jumps', falseGap.length === 0)

const pathClips = pathConnectorClips(events, 5.5)
const pathLeg = pathClips.find((c) => c.ownerEventId === 'prev' && c.targetEventId === 'ro')
assert('path leg exists for prev→ro', Boolean(pathLeg))
if (pathLeg) {
  assert('ample gap path clip is not time-stressed', !pathClipTimeStressed(events, pathLeg))
}

const tightRo = { ...ro, time: { startSec: 2.2, durationSec: 1 } }
const tightEvents = [prev, tightRo]
const tightClips = pathConnectorClips(tightEvents, 5.5)
const tightLeg = tightClips.find((c) => c.ownerEventId === 'prev')
assert('tight gap path clip is time-stressed', Boolean(tightLeg && pathClipTimeStressed(tightEvents, tightLeg)))

const midJump = jump('intrude', 1.0, 1, 0, 0.8)
const intrudeEvents = [prev, midJump, ro]
const intrudeClips = pathConnectorClips(intrudeEvents, 5.5)
const intrudeLeg = intrudeClips.find((c) => c.ownerEventId === 'prev' && c.targetEventId === 'ro')
assert(
  'element overlapping glide window is time-stressed',
  Boolean(intrudeLeg && pathClipTimeStressed(intrudeEvents, intrudeLeg)),
)

if (failed) {
  console.error(`[ERROR]: ${failed} path time conflict test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path time conflict tests passed')
