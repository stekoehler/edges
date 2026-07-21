/** Unit checks for canvas grid LOD + pane snap. */

import {
  CROSS_INTERVAL_MIN_M,
  crossIntervalM,
  RINK_PX_PER_M,
  rinkCenterPan,
  RINK_TIMELINE_BIAS_PX,
  visibleMeterBounds,
} from '../src/lib/studio/canvasView'
import { snapPaneRect, snapPaneResize, type PaneLayout } from '../src/lib/studio/layout'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const viewW = 1200
const viewH = 800

// Grid LOD: high zoom subdivides to 1.25 m floor
const highScale = RINK_PX_PER_M * 8
assert(crossIntervalM(highScale) === CROSS_INTERVAL_MIN_M, 'high zoom uses min interval')

// Grid LOD: default zoom uses at least 5 m
const defaultScale = RINK_PX_PER_M
assert(crossIntervalM(defaultScale) >= 5, 'default zoom stays at 5 m or coarser')

// Grid LOD: low zoom coarsens beyond 5 m
const lowScale = RINK_PX_PER_M * 0.35
assert(crossIntervalM(lowScale) >= 5, 'low zoom coarsens interval')

// Viewport culling returns finite bounds
const bounds = visibleMeterBounds({ w: viewW, h: viewH, panX: 0, panY: 0, rinkScale: highScale })
assert(bounds.xMax > bounds.xMin && bounds.yMax > bounds.yMin, 'visible bounds non-empty')

const centered = rinkCenterPan(RINK_PX_PER_M)
assert(centered.panX === -30 * RINK_PX_PER_M, 'rink center pan X')
assert(centered.panY === -15 * RINK_PX_PER_M - RINK_TIMELINE_BIAS_PX, 'rink center pan Y includes timeline bias')
const centeredBounds = visibleMeterBounds({ w: viewW, h: viewH, ...centered, rinkScale: RINK_PX_PER_M })
assert(Math.abs(centeredBounds.xMin + centeredBounds.xMax) < 1, 'centered pan spans origin on X')

const panes: PaneLayout = {
  athlete: { x: 16, y: 72, w: 280, h: 460 },
  builder: { x: 312, y: 72, w: 640, h: 108 },
  timeline: { x: 16, y: 568, w: 1168, h: 232 },
  protocol: { x: 824, y: 64, w: 360, h: 480 },
}

// Right-edge snap by trailing edge, not spurious center alignment
const snappedRight = snapPaneRect({ ...panes.protocol, x: 812, y: 64 }, panes, 'protocol', viewW, viewH)
assert(snappedRight.x === viewW - 360 - 16, 'protocol snaps to right margin')

// Mid-canvas drop stays put (no peer snap hijack)
const free = snapPaneRect({ ...panes.protocol, x: 400, y: 200 }, panes, 'protocol', viewW, viewH)
assert(free.x === 400 && free.y === 200, 'no spurious snap in open canvas')

// Timeline bottom snap
const timelineNearBottom = snapPaneRect({ ...panes.timeline, x: 16, y: 560 }, panes, 'timeline', viewW, viewH)
assert(timelineNearBottom.y === viewH - 232 - 16, 'timeline snaps flush to bottom')

// Resize snap to viewport right
const nearRight = snapPaneResize(
  { ...panes.protocol, x: 824, w: 348, h: 480 },
  panes,
  'protocol',
  viewW,
  viewH,
)
assert(nearRight.w === viewW - 824 - 16, 'resize snaps trailing edge to right margin')

console.log('[SUCCESS] canvas-grid + pane-snap checks passed')
