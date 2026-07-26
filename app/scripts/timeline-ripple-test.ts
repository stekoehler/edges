import { planRippleTimelineMove } from '../src/lib/studio/timelineRipple'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function ev(id: string, start: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: id,
    time: { startSec: start, durationSec: 1.2 },
    entry: { pos: { x: 0, y: 0 } },
    exit: { pos: { x: 0, y: 0 } },
  }
}

const a = ev('a', 0)
const b = ev('b', 2)
const c = ev('c', 4)
const events = [a, b, c]

const rippled = planRippleTimelineMove(events, 'a', 1, { musicDurationSec: 60 })
assert('ripple returns events', rippled != null)
assert('moved event at new start', rippled?.find((e) => e.id === 'a')?.time.startSec === 1)
assert('later events shift by delta', rippled?.find((e) => e.id === 'b')?.time.startSec === 3)
assert('tail shifts too', rippled?.find((e) => e.id === 'c')?.time.startSec === 5)

const noop = planRippleTimelineMove(events, 'a', 0, { musicDurationSec: 60 })
assert('tiny move returns null', noop == null)

if (failed) {
  console.error(`[ERROR]: ${failed} timeline ripple test(s) failed`)
  process.exit(1)
}

console.log('[SUCCESS]: timeline-ripple-test passed')
