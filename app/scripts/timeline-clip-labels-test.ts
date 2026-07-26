/** Timeline clip label visibility — no truncated ambiguous fragments. */

import {
  clipLabelFits,
  movementEventClipLabel,
  visibleClipLabel,
} from '../src/lib/studio/timelineClipLabels'
import type { ProgramEvent } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const pathLabel = '15 m · ~3.0 s'
assert(!clipLabelFits(pathLabel, 24, 'path'), 'narrow path clip hides label')
assert(clipLabelFits(pathLabel, 72, 'path'), 'wide enough path clip shows full label')
assert(visibleClipLabel(pathLabel, 20, 'path') === '', 'no lone "15" fragment')

const largeScale = 1.35
assert(clipLabelFits(pathLabel, 72, 'path', 1), 'baseline path fit at scale 1')
assert(!clipLabelFits(pathLabel, 72, 'path', largeScale), 'same width insufficient at large ui scale')
assert(clipLabelFits(pathLabel, 72 * largeScale, 'path', largeScale), 'proportional width at large scale')

assert(visibleClipLabel('3Lz+3T', 50, 'element') === '3Lz+3T', 'element code fits')
assert(visibleClipLabel('3Lz+3T', 30, 'element') === '', 'narrow element hides code')

const turn: ProgramEvent = {
  id: 't1',
  kind: 'step',
  time: { startSec: 10, durationSec: 1 },
  element: { code: 'Ch', level: '1' },
}
assert(movementEventClipLabel(turn) === 'Ch', 'movement clip uses element code')

console.log('[SUCCESS]: timeline-clip-labels-test passed')
