/** Unit checks for docked pane layout ratios + minimize persistence. */

import {
  applySplitDrag,
  defaultDockLayout,
  DOCK_COL_RATIO_MAX,
  dockRatiosForViewport,
  dockTargetsForViewport,
  PANE_HEADER_H,
  PANE_MINIMIZED_SIDE_W,
  resolveDockGrid,
  shouldPersistFloatingLayout,
  toggleMinimized,
} from '../src/lib/studio/dockLayout'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const viewW = 1200
const viewH = 800

const base = defaultDockLayout()
const grid = resolveDockGrid(base, viewW, viewH)

assert(grid.leftPx >= 200, 'left column meets min width')
assert(grid.rightPx >= 200, 'right column meets min width')
assert(grid.timelinePx >= 120, 'timeline row meets min height')
assert(grid.builderPx >= 120, 'builder row meets min height')
assert(grid.leftPx + grid.rightPx < viewW, 'side columns fit in viewport')

const minimizedAthlete = toggleMinimized(base, 'athlete')
const gridMinAthlete = resolveDockGrid(minimizedAthlete, viewW, viewH)
assert(gridMinAthlete.leftPx === PANE_MINIMIZED_SIDE_W, 'minimized athlete uses vertical strip width')

const shrunkRight = applySplitDrag(base, 'right', 40, viewW, viewH)
assert(shrunkRight.rightRatio < base.rightRatio, 'protocol splitter drag-right shrinks column')
assert(minimizedAthlete.leftRatio === base.leftRatio, 'minimize does not mutate left ratio')

const minimizedTimeline = toggleMinimized(base, 'timeline')
const gridMinTimeline = resolveDockGrid(minimizedTimeline, viewW, viewH)
assert(gridMinTimeline.timelinePx === PANE_HEADER_H, 'minimized timeline uses header height')
assert(minimizedTimeline.timelineRatio === base.timelineRatio, 'minimize does not mutate timeline ratio')

const wideLeft = applySplitDrag(base, 'left', 200, viewW, viewH)
assert(wideLeft.leftRatio <= DOCK_COL_RATIO_MAX, 'left ratio capped at 50%')

const dragged = applySplitDrag(base, 'timeline', -40, viewW, viewH)
assert(dragged.timelineRatio !== base.timelineRatio, 'timeline splitter updates ratio')

assert(!shouldPersistFloatingLayout('docked'), 'docked mode skips v5 persistence')
assert(shouldPersistFloatingLayout('floating'), 'floating mode persists v5 layout')

const wide = dockTargetsForViewport(1440, 900)
const narrow = dockTargetsForViewport(960, 640)
assert(wide.leftPx > narrow.leftPx, 'wider viewport scales left column px up')
assert(wide.timelinePx > narrow.timelinePx, 'taller viewport scales timeline px up')

const refRatios = dockRatiosForViewport(1200, 800)
const refGrid = resolveDockGrid({ ...defaultDockLayout(), ...refRatios, minimized: base.minimized }, 1200, 800)
assert(Math.abs(refGrid.leftPx - 254) <= 1, 'reference left column px')
assert(Math.abs(refGrid.timelinePx - 211) <= 1, 'reference timeline px')

const freshWide = defaultDockLayout(1440, 900)
const wideGrid = resolveDockGrid(freshWide, 1440, 900)
assert(wideGrid.leftPx >= 200, 'viewport-aware default meets left min width')

console.log('dock-layout-test: ok')
