import {
  occupiedRinkPositions,
  positionsTooClose,
  resolveStagingPosition,
} from '../src/lib/studio/placement'
import type { ProgramEvent } from '../src/lib/types'

function placed(id: string, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: 0, durationSec: 1.6 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: '3T', type: 'jump' },
  }
}

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const first = resolveStagingPosition([])
const second = resolveStagingPosition([placed('e1', first.x, first.y)])
assert('first slot top-left band', first.x < -20 && first.y > 8)
assert('second slot to the right', second.x > first.x + 2)
assert('second not overlapping first', !positionsTooClose(first, second))

const occupied = occupiedRinkPositions([placed('e1', 0, 0)])
assert('occupied includes placed marker', occupied.length === 1)

if (failed) {
  console.error(`[ERROR]: ${failed} staging position test(s) failed`)
  process.exit(1)
}

console.log('[OK]: staging position tests passed')
