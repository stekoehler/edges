/** WP-D — duration resolver + coach defaults. */

import {
  CANONICAL_DURATION_DEFAULTS,
  defaultDurationForPlacement,
  defaultDurationSec,
  eventDurationSec,
  resolveDurationDefaults,
} from '../src/lib/studio/durationDefaults'
import type { ProgramEvent } from '../src/lib/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(defaultDurationSec('element') === 1.6, 'canonical element default')
assert(defaultDurationSec('step') === 2, 'canonical step default')
assert(defaultDurationSec('theatrical') === 3, 'canonical theatrical default')

const legacyElement: Pick<ProgramEvent, 'kind' | 'time' | 'expressionId'> = {
  kind: 'element',
  time: { startSec: 0 },
}
assert(eventDurationSec(legacyElement) === 1.6, 'legacy element resolves to 1.6 not 1.2')

const explicit: Pick<ProgramEvent, 'kind' | 'time' | 'expressionId'> = {
  kind: 'element',
  time: { startSec: 0, durationSec: 2.2 },
}
assert(eventDurationSec(explicit) === 2.2, 'explicit duration wins')

const overrides = { element: 2 }
assert(resolveDurationDefaults(overrides).element === 2, 'coach override applies to resolver')
assert(
  defaultDurationForPlacement({ kind: 'element' }, overrides) === 2,
  'placement uses coach element default',
)

assert(
  defaultDurationForPlacement({ kind: 'element', elementCode: '3Lz' }, undefined, { '3Lz': 1.8 }) ===
    1.8,
  'per-code override wins over kind default',
)

const legacyWithCode: Pick<ProgramEvent, 'kind' | 'time' | 'expressionId' | 'element'> = {
  kind: 'element',
  time: { startSec: 0 },
  element: { code: 'StSq3', type: 'step_sequence' },
}
assert(
  eventDurationSec(legacyWithCode, undefined, { StSq3: 4.2 }) === 4.2,
  'legacy event uses per-code override before kind default',
)

assert(
  resolveDurationDefaults().element === CANONICAL_DURATION_DEFAULTS.element,
  'canonical defaults when no override',
)

console.log('[SUCCESS]: duration-defaults-test passed')
