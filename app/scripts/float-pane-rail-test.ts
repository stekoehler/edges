/** Unit checks for floating left-edge icon rail collapse/restore. */

import { defaultDockLayout } from '../src/lib/studio/dockLayout'
import { loadPaneLayout } from '../src/lib/studio/layout'
import {
  applyFloatingRailLayout,
  collapseFloatingPaneToRail,
  ensureFloatingRailState,
  expandFloatingPaneFromRail,
  floatRailRect,
  FLOAT_RAIL_ICON_SIZE,
  FLOAT_RAIL_EXPANDED_MIN_X,
  FLOAT_RAIL_PANE_ORDER,
  FLOAT_RAIL_X,
  floatingExpandedPaneRect,
  minimizedPaneRailOrder,
} from '../src/lib/studio/floatPaneRail'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const basePanes = loadPaneLayout(1200, 800)
const baseDock = defaultDockLayout()

const collapsed = collapseFloatingPaneToRail(basePanes, baseDock, 'timeline')
assert(collapsed.state.minimized.timeline, 'timeline marked minimized')
assert(collapsed.state.floatRects?.timeline?.h === basePanes.timeline.h, 'stash expanded height')
assert(collapsed.panes.timeline.w === FLOAT_RAIL_ICON_SIZE, 'rail icon width')
assert(collapsed.panes.timeline.x === FLOAT_RAIL_X, 'rail fixed x')

const twoMin = collapseFloatingPaneToRail(collapsed.panes, collapsed.state, 'builder')
const order = minimizedPaneRailOrder(twoMin.state)
assert(order[0] === 'builder' && order[1] === 'timeline', 'rail order follows pane order constant')
assert(twoMin.panes.builder.y === floatRailRect(0).y, 'first slot y')
assert(twoMin.panes.timeline.y === floatRailRect(1).y, 'second slot y')

const expanded = expandFloatingPaneFromRail(twoMin.panes, twoMin.state, 'timeline')
assert(!expanded.state.minimized.timeline, 'timeline expanded')
assert(
  expanded.panes.timeline.h === basePanes.timeline.h,
  'restore previous rect height',
)
assert(expanded.panes.builder.y === floatRailRect(0).y, 'remaining icon repacks to slot 0')

const legacy = ensureFloatingRailState(basePanes, {
  ...baseDock,
  minimized: { ...baseDock.minimized, athlete: true },
})
assert(legacy.state.floatRects?.athlete?.w === basePanes.athlete.w, 'backfill stash on load')
assert(legacy.panes.athlete.w === FLOAT_RAIL_ICON_SIZE, 'legacy minimized snaps to rail')

assert(FLOAT_RAIL_PANE_ORDER.length === 4, 'all panes have rail slots')

const contextAt16 = { x: 16, y: 72, w: 280, h: 460 }
const bumped = floatingExpandedPaneRect(
  contextAt16,
  'athlete',
  {
    ...defaultDockLayout(),
    minimized: { athlete: false, builder: true, timeline: false, protocol: false },
  },
  'floating',
)
assert(bumped.x === FLOAT_RAIL_EXPANDED_MIN_X, 'expanded pane bumps right of rail')
assert(
  floatingExpandedPaneRect(contextAt16, 'athlete', defaultDockLayout(), 'floating').x === 16,
  'no bump when rail inactive',
)

console.log('float-pane-rail-test: ok')
