import {
  buildRinkViewportContext,
  nudgeOutsidePanes,
  visibleRinkCenterMeters,
  visibleRinkPixelCenter,
  visibleRinkPixelRect,
} from '../src/lib/studio/rinkViewport'
import { rinkCenterPanForCell, RINK_PX_PER_M, viewPxToRinkMeters } from '../src/lib/studio/canvasView'
import { defaultDockLayout, resolveDockGrid } from '../src/lib/studio/dockLayout'
import {
  resolveVisibleStagingPosition,
} from '../src/lib/studio/placement'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function placed(id: string, x: number, y: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: 0, durationSec: 1.6 },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
    element: { code: '3T', type: 'jump' },
  }
}

const studioW = 1200
const studioH = 800
const dockState = defaultDockLayout(studioW, studioH)
const grid = resolveDockGrid(dockState, studioW, studioH)
const canvasW = Math.max(0, studioW - grid.leftPx - grid.rightPx)
const canvasH = Math.max(0, grid.mainH - grid.builderPx)
const rinkScale = RINK_PX_PER_M
const dockPan = rinkCenterPanForCell(rinkScale, canvasW, canvasH)

const dockLayout = {
  paneLayoutMode: 'docked' as const,
  studioW,
  studioH,
  dockState,
  panes: {
    athlete: { x: 16, y: 72, w: 280, h: 460 },
    builder: { x: 312, y: 72, w: 640, h: 108 },
    timeline: { x: 16, y: 540, w: 1168, h: 232 },
    protocol: { x: 840, y: 72, w: 360, h: 460 },
  },
}

const dockedCtx = buildRinkViewportContext(
  dockLayout,
  { w: canvasW, h: canvasH, ...dockPan },
  rinkScale,
)

const dockRect = visibleRinkPixelRect(dockedCtx)
assert('docked visible rect uses canvas cell', dockRect != null && dockRect.w > 0 && dockRect.h > 0)

const dockCenter = visibleRinkCenterMeters(dockedCtx)
assert('docked center is near rink origin', dockCenter != null && Math.abs(dockCenter.x) < 8 && Math.abs(dockCenter.y) < 8)

const floatingLayout = {
  ...dockLayout,
  paneLayoutMode: 'floating' as const,
}

const floatingCtx = buildRinkViewportContext(
  floatingLayout,
  { w: 1200, h: 800, panX: -420, panY: -147 },
  14,
)

const paneOverCenter = nudgeOutsidePanes(
  600,
  400,
  1200,
  800,
  [{ x: 500, y: 300, w: 200, h: 200 }],
)
assert('nudge escapes pane covering center', paneOverCenter.x < 500 || paneOverCenter.x > 700 || paneOverCenter.y < 300 || paneOverCenter.y > 500)

const floatCenter = visibleRinkPixelCenter(
  buildRinkViewportContext(
    {
      ...floatingLayout,
      panes: {
        ...floatingLayout.panes,
        athlete: { x: 0, y: 0, w: 1, h: 1 },
        protocol: { x: 1199, y: 0, w: 1, h: 1 },
        timeline: { x: 0, y: 799, w: 1, h: 1 },
        builder: { x: 590, y: 390, w: 20, h: 20 },
      },
    },
    { w: 1200, h: 800, panX: 0, panY: 0 },
    14,
  ),
)
assert(
  'floating center nudges off pane at geometric center',
  floatCenter != null &&
    !(floatCenter.x >= 590 && floatCenter.x < 610 && floatCenter.y >= 390 && floatCenter.y < 410),
)

const seed = visibleRinkCenterMeters(dockedCtx)!
const staged = resolveVisibleStagingPosition([], dockedCtx)
assert('visible staging near viewport center', Math.hypot(staged.x - seed.x, staged.y - seed.y) < 6)

const occupiedCenter = resolveVisibleStagingPosition([placed('e1', seed.x, seed.y)], dockedCtx)
assert('occupied center spirals to free slot', Math.hypot(occupiedCenter.x - seed.x, occupiedCenter.y - seed.y) > 1.5)

const fallback = resolveVisibleStagingPosition([], null)
assert('null ctx falls back to top-left band', fallback.x < -20 && fallback.y > 8)

const pxCenter = visibleRinkPixelCenter(dockedCtx)!
const pxMeters = viewPxToRinkMeters(pxCenter.x, pxCenter.y, dockedCtx.canvasView)
assert(
  'viewPxToRinkMeters matches visible center meters',
  dockCenter != null && Math.hypot(pxMeters.x - dockCenter.x, pxMeters.y - dockCenter.y) < 0.2,
)

if (failed) {
  console.error(`[ERROR]: ${failed} rink viewport test(s) failed`)
  process.exit(1)
}

console.log('[OK]: rink viewport tests passed')
