import {
  FREEHAND_FIT_ERROR_M,
  fitCubicBezierPath,
  simplifyRDP,
} from '../src/lib/studio/curveFit'
import {
  appendFreehandStroke,
  type PathDrawAppendInput,
  type SnapAnchor,
} from '../src/lib/studio/pathDraw'
import { cubicPoint } from '../src/lib/studio/pathMetrics'
import type { CubicSegment, Point, ProgramEvent } from '../src/lib/types'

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

function nearestDistanceToSegments(segments: CubicSegment[], point: Point, steps = 60): number {
  let best = Infinity
  for (const seg of segments) {
    for (let i = 0; i <= steps; i++) {
      const p = cubicPoint(seg, i / steps)
      const d = Math.hypot(p.x - point.x, p.y - point.y)
      if (d < best) best = d
    }
  }
  return best
}

// --- simplifyRDP ---

const noisyLine: Point[] = []
for (let i = 0; i <= 20; i++) {
  const x = (i / 20) * 10
  const jitter = i % 2 === 0 ? 0.02 : -0.02
  noisyLine.push({ x, y: jitter })
}
const simplifiedLine = simplifyRDP(noisyLine, 0.12)
assert('RDP collapses a noisy near-straight stroke to just its endpoints', simplifiedLine.length === 2)

const lCorner: Point[] = []
for (let i = 0; i <= 10; i++) lCorner.push({ x: (i / 10) * 5, y: 0 })
for (let i = 1; i <= 10; i++) lCorner.push({ x: 5, y: (i / 10) * 5 })
const simplifiedCorner = simplifyRDP(lCorner, 0.12)
assert('RDP preserves a genuine sharp corner', simplifiedCorner.length >= 3)
const cornerPoint = simplifiedCorner.find((p) => Math.abs(p.x - 5) < 1e-6 && p.y < 0.5)
assert('RDP-preserved corner sits at the actual L-bend', cornerPoint != null)

// --- fitCubicBezierPath ---

const straightLine: Point[] = []
for (let i = 0; i <= 10; i++) straightLine.push({ x: (i / 10) * 10, y: 0 })
const straightFit = fitCubicBezierPath(straightLine, 0.05)
assert('a straight-line stroke fits to exactly one segment', straightFit.length === 1)
assert(
  'straight-line fit keeps control points collinear with the line',
  straightFit.length === 1 &&
    Math.abs(straightFit[0].p1.y) < 1e-6 &&
    Math.abs(straightFit[0].p2.y) < 1e-6,
)

const arcPoints: Point[] = []
const center = { x: 0, y: 8 }
const radius = 8
const steps = 40
for (let i = 0; i <= steps; i++) {
  const theta = -Math.PI / 2 + (i / steps) * (Math.PI / 2)
  arcPoints.push({
    x: center.x + radius * Math.cos(theta),
    y: center.y + radius * Math.sin(theta),
  })
}
const arcErrorToleranceM = 0.15
const arcFit = fitCubicBezierPath(arcPoints, arcErrorToleranceM)
assert('a smooth arc stroke fits to a small handful of segments', arcFit.length >= 1 && arcFit.length <= 6)
const worstArcError = arcPoints.reduce(
  (worst, p) => Math.max(worst, nearestDistanceToSegments(arcFit, p)),
  0,
)
assert(
  `every arc sample lands within tolerance of the fitted curve (worst ${worstArcError.toFixed(4)}m)`,
  worstArcError <= arcErrorToleranceM * 1.5,
)

// --- appendFreehandStroke: fresh draw pins its start to the owner's real anchor ---

const solo = step('solo', 10, 0, 0)
const soloEvents = [solo]
const soloSession: PathDrawAppendInput = { eventId: 'solo', draftSegments: [] }
const soloRaw: Point[] = [
  { x: 0.4, y: 0.25 }, // deliberately off the true anchor — simulates an imprecise pointerdown
  { x: 2, y: 1 },
  { x: 4, y: 1.1 },
  { x: 5, y: 0.05 },
]
const soloResult = appendFreehandStroke(
  soloSession,
  solo,
  soloRaw,
  soloRaw[soloRaw.length - 1],
  undefined,
  soloEvents,
)
assert('freehand fresh-draw produces at least one segment', soloResult.draftSegments.length > 0)
assert(
  "freehand fresh-draw pins its start to the owner's anchor, not the first raw sample",
  soloResult.draftSegments.length > 0 &&
    Math.abs(soloResult.draftSegments[0].p0.x - 0) < 1e-9 &&
    Math.abs(soloResult.draftSegments[0].p0.y - 0) < 1e-9,
)
assert('freehand fresh-draw keeps ownership on the armed event', soloResult.ownerEventId === 'solo')

// --- appendFreehandStroke: snapping to an earlier event's anchor merges ownership onto it ---

const tw2 = step('tw2', 40, 0, 0)
const ch2 = step('ch2', 43, 5, 0)
const mo2 = step('mo2', 46, 10, 0)
const events2 = [tw2, ch2, mo2]
const session2: PathDrawAppendInput = { eventId: 'mo2', draftSegments: [] }
const raw2: Point[] = [
  { x: 9.6, y: 0.3 },
  { x: 8, y: 1 },
  { x: 6, y: 0.6 },
  { x: 5.1, y: 0.05 },
]
const anchor2: SnapAnchor = { point: { x: 5, y: 0 }, eventId: 'ch2', role: 'exit' }
const result2 = appendFreehandStroke(session2, mo2, raw2, { x: 5, y: 0 }, anchor2, events2)
assert('freehand merge-into-earlier-owner reassigns ownership to the earlier event', result2.ownerEventId === 'ch2')
assert(
  "freehand merge-into-earlier-owner ends exactly at the later event's own anchor",
  result2.draftSegments.length > 0 &&
    Math.abs(result2.draftSegments[result2.draftSegments.length - 1].p3.x - 10) < 1e-9 &&
    Math.abs(result2.draftSegments[result2.draftSegments.length - 1].p3.y - 0) < 1e-9,
)

// --- appendFreehandStroke: a new leg started from where the last leg landed (legEnd hand-off) ---

const priorSeg: CubicSegment = {
  p0: { x: 10, y: 0 },
  p1: { x: 8, y: 1 },
  p2: { x: 6, y: 1 },
  p3: { x: 5, y: 0 },
}
const session3: PathDrawAppendInput = { eventId: 'mo2', draftSegments: [priorSeg] }
const raw3: Point[] = [
  { x: 4.6, y: -0.2 },
  { x: 3, y: -1 },
  { x: 1, y: -0.5 },
  { x: 0.1, y: 0.02 },
]
const anchor3: SnapAnchor = { point: { x: 0, y: 0 }, eventId: 'tw2', role: 'entry' }
const result3 = appendFreehandStroke(session3, mo2, raw3, { x: 0, y: 0 }, anchor3, events2)
assert('freehand leg hand-off reassigns ownership to where the last leg landed', result3.ownerEventId === 'ch2')
assert(
  'freehand leg hand-off starts fresh from that anchor, not the discarded prior segment',
  result3.draftSegments.length > 0 &&
    Math.abs(result3.draftSegments[0].p0.x - 5) < 1e-9 &&
    Math.abs(result3.draftSegments[0].p0.y - 0) < 1e-9,
)
assert(
  'freehand leg hand-off ends at the newly snapped anchor',
  result3.draftSegments.length > 0 &&
    Math.abs(result3.draftSegments[result3.draftSegments.length - 1].p3.x - 0) < 1e-9 &&
    Math.abs(result3.draftSegments[result3.draftSegments.length - 1].p3.y - 0) < 1e-9,
)

if (failed) {
  console.error(`[ERROR]: ${failed} curve fit test(s) failed`)
  process.exit(1)
}

console.log(`[OK]: curve fit tests passed (default fit error ${FREEHAND_FIT_ERROR_M}m)`)
