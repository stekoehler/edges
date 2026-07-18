import {
  collectPathEndpointLinks,
  moveEventOnRinkPreservingPaths,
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

const p2yBefore = e1.pathCurve.segments[0].p2.y
const p3yBefore = e1.pathCurve.segments[0].p3.y
const bendOffsetBefore = p2yBefore - p3yBefore
const moved = moveEventOnRinkPreservingPaths([e1, e2], 'e2', { x: 8, y: -1 })
const owner = moved.find((e) => e.id === 'e1')!
const seg = owner.pathCurve!.segments[0]
assert('p3 follows moved target', Math.abs(seg.p3.x - 8) < 0.01 && Math.abs(seg.p3.y - -1) < 0.01)
assert('bend offset preserved', Math.abs(seg.p2.y - seg.p3.y - bendOffsetBefore) < 0.01)

if (failed) {
  console.error(`[ERROR]: ${failed} path preserve test(s) failed`)
  process.exit(1)
}

console.log('[OK]: path preserve tests passed')
