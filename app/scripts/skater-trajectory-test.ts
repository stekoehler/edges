import {
  skaterPositionAtSec,
  skaterPlaybackContextAtSec,
  playbackRevealOpacity,
  pathMapRevealProgress,
} from '../src/lib/studio/skaterTrajectory'
import { applyStepSequenceSync } from '../src/lib/engine/stepSequence'
import { extrapolatedPlayheadSec } from '../src/lib/studio/smoothPlayhead'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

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

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const e1 = jump('e1', 0, -5, 2)
const e2 = jump('e2', 4, 5, -2)
e1.pathCurve = {
  kind: 'bezier',
  segments: [
    {
      p0: { x: -5, y: 2 },
      p1: { x: -1, y: 4 },
      p2: { x: 2, y: 3 },
      p3: { x: 5, y: -2 },
    },
  ],
}

const atHold = skaterPositionAtSec([e1, e2], 0.5)
assert('hold at first element', atHold != null && Math.abs(atHold.x - -5) < 0.01)

const holdCtx = skaterPlaybackContextAtSec([e1, e2], 0.5)
assert('jump hold accent', holdCtx?.accent === 'hop')

const atGlide = skaterPositionAtSec([e1, e2], 2.5)
assert('glide between elements', atGlide != null && atGlide.x > -5 && atGlide.x < 5)

const atSecond = skaterPositionAtSec([e1, e2], 4.5)
assert('hold at second element', atSecond != null && Math.abs(atSecond.x - 5) < 0.01)

assert('dim before skated', playbackRevealOpacity(3, 2, true) === 0.3)
assert('full after skated', playbackRevealOpacity(3, 3, true) === 1)
assert('idle full opacity', playbackRevealOpacity(3, 1, false) === 1)

const beforeGlide = pathMapRevealProgress(e1, [e1, e2], 1.5, true)
assert('path not revealed before glide', beforeGlide.revealedFraction < 0.01)

const midGlide = pathMapRevealProgress(e1, [e1, e2], 2.5, true)
assert(
  'path partially revealed mid-glide',
  midGlide.revealedFraction > 0.15 && midGlide.revealedFraction < 0.85,
)

const afterGlide = pathMapRevealProgress(e1, [e1, e2], 4, true)
assert('path fully revealed after glide', afterGlide.revealedFraction >= 0.99)

// Long gap vs short physics glide — reveal must follow gap clock (same as skater), not clip.dur.
const g1 = jump('g1', 0, 0, 0)
const g2 = jump('g2', 10, 10, 0)
g1.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 0, y: 0 }, p1: { x: 8, y: 4 }, p2: { x: 18, y: 2 }, p3: { x: 10, y: 0 } },
  ],
}
const gapStart = 1.6
const gapEnd = 10
const gapSpan = gapEnd - gapStart
const midGap = gapStart + gapSpan / 2
const midProg = pathMapRevealProgress(g1, [g1, g2], midGap, true)
assert('half gap ≈ half path revealed', Math.abs(midProg.revealedFraction - 0.5) < 0.06)

const atPhysicsEnd = gapStart + 5
const earlyProg = pathMapRevealProgress(g1, [g1, g2], atPhysicsEnd, true)
const expectedEarly = (5 / gapSpan)
assert(
  'physics clip end does not complete path when gap is longer',
  Math.abs(earlyProg.revealedFraction - expectedEarly) < 0.06 &&
    earlyProg.revealedFraction < 0.85,
)

const extrap = extrapolatedPlayheadSec(10, 1000, 1500, 120)
assert('smooth playhead extrapolates', Math.abs(extrap - 10.5) < 0.01)
assert('smooth playhead clamps to duration', extrapolatedPlayheadSec(119, 0, 2000, 120) === 120)

function theatrical(id: string, start: number, dur: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'theatrical',
    label: id,
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
  }
}

function step(id: string, start: number, x: number, y: number, dur = 1): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: dur },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: id, type: 'step' },
  }
}

// Long theatrical hold overlapping later steps — later segment must win at playback time.
const opening = theatrical('opening', 0, 50, 0, 0)
const ro = step('ro', 45, 8, 2)
const mo = step('mo', 47, 12, 1)
const atMo = skaterPositionAtSec([opening, ro, mo], 47.2)
assert(
  'overlapping hold loses to later step',
  atMo != null && Math.abs(atMo.x - 12) < 0.01 && Math.abs(atMo.y - 1) < 0.01,
)

// Multi-hop path: timeline glide A→C follows curve through intermediate anchor B.
const hopA = step('hopA', 0, 0, 0, 1)
const hopB = step('hopB', 5, 5, 0, 1)
const hopC = jump('hopC', 20, 15, 0, 1.6)
hopA.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 0, y: 0 }, p1: { x: 2, y: 2 }, p2: { x: 4, y: 2 }, p3: { x: 5, y: 0 } },
    { p0: { x: 5, y: 0 }, p1: { x: 8, y: 2 }, p2: { x: 12, y: 1 }, p3: { x: 15, y: 0 } },
  ],
}
const midHopGlide = skaterPositionAtSec([hopA, hopB, hopC], 12)
assert(
  'multi-hop glide follows path curve',
  midHopGlide != null && midHopGlide.x > 6 && midHopGlide.x < 14,
)

// Compiled StSq shell must not hold skater at sequence exit — child turns drive position.
const stsqDoc: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'W',
  rink: { standard: 'olympic', units: 'm', origin: 'center' },
  music: { durationSec: 120 },
  ruleset: { id: 'profile.junior-ladies-sp', sovTableId: 'isu.elements.2025-26' },
  events: [
    {
      id: 'sq1',
      kind: 'element',
      label: 'StSqB',
      time: { startSec: 45, durationSec: 4 },
      element: { code: 'StSqB', type: 'step_sequence' },
      entry: { pos: { x: 2, y: 0 } },
      exit: { pos: { x: 12, y: 0 } },
    },
    {
      id: 'ro',
      kind: 'step',
      label: 'Ro',
      time: { startSec: 45, durationSec: 1 },
      stepSequenceRef: 'sq1',
      entry: { pos: { x: 2, y: 0 } },
      exit: { pos: { x: 2, y: 0 } },
      element: { code: 'Ro', type: 'step_turn' },
    },
    {
      id: 'mo',
      kind: 'step',
      label: 'Mo',
      time: { startSec: 47, durationSec: 1 },
      stepSequenceRef: 'sq1',
      entry: { pos: { x: 5, y: 0 } },
      exit: { pos: { x: 5, y: 0 } },
      element: { code: 'Mo', type: 'step_turn' },
    },
    jump('j2', 55, 15, 0),
  ],
}
const syncedStsq = applyStepSequenceSync(stsqDoc)
const duringMo = skaterPositionAtSec(syncedStsq.events, 47.2)
assert(
  'compiled StSq shell ignored — skater at child turn',
  duringMo != null && Math.abs(duringMo.x - 5) < 0.01,
)
const afterMo = skaterPositionAtSec(syncedStsq.events, 49)
assert(
  'after StSq turns skater glides toward next element, not shell exit',
  afterMo != null && afterMo.x > 5 && afterMo.x < 15,
)

if (failed) {
  console.error(`[ERROR]: ${failed} skater trajectory test(s) failed`)
  process.exit(1)
}

console.log('[OK]: skater trajectory tests passed')
