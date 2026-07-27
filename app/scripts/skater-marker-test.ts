/** Skater pin marker — initial helper. */

import { skaterDisplayInitial } from '../src/lib/studio/skaterMarker'
import { skaterPlaybackAtSec } from '../src/lib/studio/skaterTrajectory'
import type { ProgramEvent } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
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

assert(skaterDisplayInitial('Alex Rivera') === 'AR', 'first + last initial')
assert(skaterDisplayInitial('Jordan') === 'J', 'single name initial')
assert(skaterDisplayInitial('') === '?', 'empty label fallback')

const e1 = jump('e1', 0, -10, 0)
const e2 = jump('e2', 4, 10, 0)
const glidePose = skaterPlaybackAtSec([e1, e2], 2.5)
assert(glidePose != null, 'glide pose present')
assert(glidePose!.x > -10 && glidePose!.x < 10, 'glide between anchors')

console.log('[SUCCESS]: skater-marker-test passed')
