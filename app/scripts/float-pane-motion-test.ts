/** Motion target helpers for floating pane shrink-to-rail. */

import { defaultDockLayout } from '../src/lib/studio/dockLayout'
import {
  collapseMotionTarget,
  expandMotionTarget,
  floatPaneMotionTiming,
  FLOAT_MOTION_MIN_MS,
  railSlotAfterCollapse,
} from '../src/lib/studio/floatPaneMotion'
import { floatRailRect } from '../src/lib/studio/floatPaneRail'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const base = defaultDockLayout()

assert(railSlotAfterCollapse(base, 'athlete') === 0, 'first collapse slot is athlete')
const withTimeline = {
  ...base,
  minimized: { ...base.minimized, athlete: true, builder: true },
}
assert(railSlotAfterCollapse(withTimeline, 'timeline') === 2, 'timeline third slot after athlete+builder')
assert(
  collapseMotionTarget(withTimeline, 'timeline').y === floatRailRect(2).y,
  'collapse target uses computed slot',
)

const saved = { x: 400, y: 120, w: 420, h: 360 }
const expandTo = expandMotionTarget(
  { ...withTimeline, minimized: { ...withTimeline.minimized, timeline: true }, floatRects: { timeline: saved } },
  'timeline',
  saved,
  'floating',
)
assert(expandTo.w === saved.w, 'expand target restores saved width')
assert(expandTo.h === saved.h, 'expand target restores saved height')

const contextFrom = { x: 60, y: 64, w: 320, h: 480 }
const contextRail = collapseMotionTarget(base, 'athlete')
assert(
  floatPaneMotionTiming(contextFrom, contextRail).durationMs === FLOAT_MOTION_MIN_MS,
  'context short travel uses minimum duration',
)

const protocolFrom = { x: 820, y: 64, w: 380, h: 520 }
const protocolRail = collapseMotionTarget(base, 'protocol')
const protocolTiming = floatPaneMotionTiming(protocolFrom, protocolRail)
assert(protocolTiming.durationMs > 520, 'protocol far travel stretches duration')
assert(
  protocolTiming.durationMs > floatPaneMotionTiming(contextFrom, contextRail).durationMs,
  'far panes animate slower than context',
)

console.log('[SUCCESS]: float-pane-motion-test passed')
