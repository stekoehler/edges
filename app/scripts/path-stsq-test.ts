/**
 * Staging an element after an StSq must not rewire the leg that already runs into the StSq.
 * Run: npx vite-node scripts/path-stsq-test.ts
 */
import { autoConnectPathLeg, repairPathLegs } from '../src/lib/studio/pathDraw'
import type { CubicSegment, ProgramEvent } from '../src/lib/types'

let failed = 0
function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const el = (id: string, t: number, x: number, y: number, type = 'jump'): ProgramEvent => ({
  id,
  kind: 'element',
  label: id,
  time: { startSec: t, durationSec: 2 },
  element: { code: id, type } as ProgramEvent['element'],
  entry: { pos: { x, y } },
  exit: { pos: { x, y } },
})
const seg = (a: [number, number], b: [number, number]): CubicSegment => ({
  p0: { x: a[0], y: a[1] },
  p1: { x: a[0] + 2, y: a[1] + 2 },
  p2: { x: b[0] - 2, y: b[1] + 2 },
  p3: { x: b[0], y: b[1] },
})

const A = el('A', 0, -10, 0)
const S = el('S', 3, 0, 5, 'step_sequence')
A.pathCurve = { kind: 'bezier', segments: [seg([-10, 0], [0, 5])] }

const withB = [A, S, el('B', 6, 10, 0)]
const connected = autoConnectPathLeg('B', withB)
const a = connected.find((e) => e.id === 'A')!
check('A->StSq leg survives staging next element', a.pathCurve?.segments.length === 1 && a.pathCurve.segments[0].p3.x === 0)

S.pathCurve = { kind: 'bezier', segments: [seg([0, 5], [10, 0])] }
for (const harvest of [true, false]) {
  const out = repairPathLegs([A, S, el('B', 6, 10, 0)], { harvestInferredLegs: harvest })
  const aa = out.find((e) => e.id === 'A')!
  const ss = out.find((e) => e.id === 'S')!
  check(`repair (harvest=${harvest}) keeps A->StSq`, aa.pathCurve?.segments.at(-1)?.p3.x === 0)
  check(`repair (harvest=${harvest}) keeps StSq->B`, ss.pathCurve?.segments.length === 1)
}

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: path-stsq-test passed')
