import {
  collectPathEndpointLinks,
  moveEventOnRinkPreservingPaths,
  resyncPathEndpointPositions,
} from '../src/lib/studio/pathDraw'
import type { ProgramEvent } from '../src/lib/types'

function jump(id: string, start: number, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    label: id,
    time: { startSec: start, durationSec: 1.6 },
    element: { code: id, type: 'jump' },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
  }
}

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

// --- single leg: target moves ---
const e1 = jump('e1', 0, -5, 2)
const e2 = jump('e2', 2, 5, -2)
e1.pathCurve = {
  kind: 'bezier',
  segments: [
    {
      p0: { x: -5, y: 2 },
      p1: { x: -2, y: 4 },
      p2: { x: 2, y: 3 },
      p3: { x: 5, y: -2 },
    },
  ],
}

const links = collectPathEndpointLinks([e1, e2])
assert('p0 linked to owner exit', links.some((l) => l.end === 'p0' && l.anchorEventId === 'e1'))
assert('p3 linked to target exit', links.some((l) => l.end === 'p3' && l.anchorEventId === 'e2'))

const bendOffsetBefore = e1.pathCurve.segments[0].p2.y - e1.pathCurve.segments[0].p3.y
const moved = moveEventOnRinkPreservingPaths([e1, e2], 'e2', { x: 8, y: -1 })
const owner = moved.find((e) => e.id === 'e1')!
const seg = owner.pathCurve!.segments[0]
assert('p3 follows moved target', Math.abs(seg.p3.x - 8) < 0.01 && Math.abs(seg.p3.y - -1) < 0.01)
assert('bend offset preserved', Math.abs(seg.p2.y - seg.p3.y - bendOffsetBefore) < 0.01)

// --- owner moves: path start follows ---
const e3 = jump('e3', 0, 0, 0)
const e4 = jump('e4', 2, 10, 0)
e3.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 0, y: 0 }, p1: { x: 3, y: 2 }, p2: { x: 7, y: 1 }, p3: { x: 10, y: 0 } },
  ],
}
const p1yBefore = e3.pathCurve.segments[0].p1.y
const movedOwner = moveEventOnRinkPreservingPaths([e3, e4], 'e3', { x: -4, y: 1 })
const o3 = movedOwner.find((e) => e.id === 'e3')!
const s0 = o3.pathCurve!.segments[0]
assert('p0 follows owner exit', Math.abs(s0.p0.x - -4) < 0.01 && Math.abs(s0.p0.y - 1) < 0.01)
assert('p1 offset preserved on owner move', Math.abs(s0.p1.y - s0.p0.y - (p1yBefore - 0)) < 0.01)

// --- resync endpoints only: bend handles untouched ---
const e5 = jump('e5', 0, 2, 2)
e5.pathCurve = {
  kind: 'bezier',
  segments: [
    { p0: { x: 2, y: 2 }, p1: { x: 4, y: 5 }, p2: { x: 6, y: 4 }, p3: { x: 8, y: 2 } },
  ],
}
const p1Before = e5.pathCurve.segments[0].p1
e5.exit = { pos: { x: 3, y: 2 } }
const resynced = resyncPathEndpointPositions(e5, e5.pathCurve.segments, [e5])
assert('resync moves p0 to exit', Math.abs(resynced[0].p0.x - 3) < 0.01)
assert('resync preserves p1 offset', Math.abs(resynced[0].p1.x - p1Before.x - 1) < 0.01)

if (failed) {
  console.error(`[ERROR]: ${failed} path preserve test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path preserve tests passed')
