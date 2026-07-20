/** Timeline zoom bounds + ruler hierarchy. */

import {
  TIMELINE_ZOOM_MAX,
  TIMELINE_ZOOM_MIN,
  clampZoom,
  clientXToSec,
  formatZoomLevel,
  isOnTickGrid,
  parseZoomLevel,
  resetTimelineView,
  rulerTickPlan,
  stepTimelineZoomIn,
  stepTimelineZoomOut,
  ticksOnStep,
  timelineViewStart,
  timelineZoom,
  visibleDuration,
} from '../src/lib/studio/timelineView'
import { get } from 'svelte/store'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(TIMELINE_ZOOM_MIN === 0.25, 'min zoom 0.25')
assert(clampZoom(0.1) === 0.25, 'clamp below min')
assert(clampZoom(64) === TIMELINE_ZOOM_MAX, 'clamp above max')

assert(Math.abs(stepTimelineZoomOut(1.2) - 1) < 1e-6, 'zoom out step is multiplicative')
assert(Math.abs(stepTimelineZoomIn(1) - 1.2) < 1e-6, 'zoom in step is multiplicative')
assert(parseZoomLevel('4.7×') === 4.7, 'manual parse accepts × suffix')
assert(parseZoomLevel('99') === TIMELINE_ZOOM_MAX, 'manual parse clamps high')
assert(formatZoomLevel(1) === '1×', '1× display at home')
assert(visibleDuration(160, 0.25) === 640, '0.25× shows 4× program duration')

timelineZoom.set(4)
timelineViewStart.set(12)
resetTimelineView()
assert(get(timelineZoom) === 1, 'reset → 1×')
assert(get(timelineViewStart) === 0, 'reset → start at 0')

const full = rulerTickPlan(160, 700)
assert(full.majorSec === 10, 'full timeline → 10 s majors')
assert(full.subMajorSec === 5, 'full timeline → 5 s labeled sub-majors')
assert(full.secondSec === 1, 'full timeline → faint 1 s ticks')
assert(full.halfSec === 0, 'full timeline — no half-second ticks')
assert(!full.labelSeconds, 'full timeline — no second labels')

const zoomed = rulerTickPlan(25, 700)
assert(zoomed.labelSeconds, 'zoomed in → label seconds')
assert(zoomed.majorSec === 10, 'zoomed → keep 10 s majors')

const extreme = rulerTickPlan(5, 700)
assert(extreme.majorSec === 1, 'very high zoom — 1 s is tier-A major')
assert(extreme.fineSec >= 0.1, 'very high zoom → tier-C sub-second ticks')
assert(extreme.halfSec === 0.5, 'very high zoom → tier-B half-second ticks')

const finer = rulerTickPlan(4, 900)
assert(finer.fineSec === 0.05, 'extreme px density → 50 ms ticks')

const subFives = ticksOnStep(0, 20, 5, [10])
assert(subFives.includes(5) && subFives.includes(15), '5 s ticks between 10 s majors')
assert(!subFives.includes(10), 'exclude major grid')

assert(isOnTickGrid(10, 10), 'on grid')
assert(!isOnTickGrid(7, 5), 'off 5 s grid')

const mockLane = {
  getBoundingClientRect: () => ({ left: 0, width: 800, top: 0, height: 24, right: 800, bottom: 24 }),
} as HTMLElement
const dur = 160
const zoom = 4
const secMid = clientXToSec(400, mockLane, dur, 0, zoom)
const secDrag = clientXToSec(500, mockLane, dur, 0, zoom)
assert(Math.abs(secMid - 20) < 0.2, 'viewport center at 4× ≈ 20 s')
assert(Math.abs(secDrag - secMid - 5) < 0.2, '100 px drag at 4× ≈ 5 s (zoom-aware)')

console.log('[SUCCESS]: timeline-zoom-test passed')
