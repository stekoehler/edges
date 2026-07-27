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
  paneOverlapsRailColumn,
  PANE_RAIL_SYMBOLS,
} from '../src/lib/studio/floatPaneRail'
import { MATERIAL_SYMBOL_PATHS } from '../src/lib/studio/materialSymbols'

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

assert(PANE_RAIL_SYMBOLS.athlete === 'person', 'context symbol')
assert(PANE_RAIL_SYMBOLS.builder === 'draw', 'design symbol')
assert(PANE_RAIL_SYMBOLS.timeline === 'timer', 'timeline symbol')
assert(PANE_RAIL_SYMBOLS.protocol === 'assignment_turned_in', 'protocol symbol')
assert(MATERIAL_SYMBOL_PATHS.draw.length > 20, 'material path data present')
assert(MATERIAL_SYMBOL_PATHS.undo.includes('280-200'), 'undo symbol path')
assert(MATERIAL_SYMBOL_PATHS.redo.includes('396-200'), 'redo symbol path')
assert(MATERIAL_SYMBOL_PATHS.folder.includes('160-160'), 'folder symbol path')
assert(MATERIAL_SYMBOL_PATHS.edit_document.includes('200-120'), 'edit symbol path')
assert(MATERIAL_SYMBOL_PATHS.audio_file.includes('430-200'), 'audio file symbol path')

const contextNearRail = { x: 16, y: 40, w: 280, h: 460 }
const railActive = {
  ...defaultDockLayout(),
  minimized: { athlete: false, builder: true, timeline: true, protocol: false },
}
const bumped = floatingExpandedPaneRect(contextNearRail, 'athlete', railActive, 'floating')
assert(bumped.x === FLOAT_RAIL_EXPANDED_MIN_X, 'upper pane overlapping rail bumps right')
assert(
  floatingExpandedPaneRect(contextNearRail, 'athlete', defaultDockLayout(), 'floating').x === 16,
  'no bump when rail inactive',
)

assert(
  floatingExpandedPaneRect(basePanes.timeline, 'timeline', railActive, 'floating').x ===
    basePanes.timeline.x,
  'timeline (lower band) ignores rail gutter',
)
assert(paneOverlapsRailColumn(basePanes.timeline, railActive) === false, 'timeline misses rail column')

console.log('float-pane-rail-test: ok')
