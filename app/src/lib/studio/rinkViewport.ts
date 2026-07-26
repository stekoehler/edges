/** Unobscured rink viewport — pane-aware staging center (headless-testable). */

import {
  type CanvasViewState,
  RINK_TIMELINE_BIAS_PX,
  rinkCenterPanForCell,
  viewPxToRinkMeters,
} from './canvasView'
import { resolveDockGrid, type DockLayoutState } from './dockLayout'
import {
  floatRailRect,
  floatingExpandedPaneRect,
  minimizedPaneRailOrder,
} from './floatPaneRail'
import { type PaneId, type PaneLayout, type PaneRect } from './layout'
import type { PaneLayoutMode } from './studioConfig'
import type { Point } from '../types'

export interface PixelRect {
  x: number
  y: number
  w: number
  h: number
}

export interface RinkViewportContext {
  paneLayoutMode: PaneLayoutMode
  studioW: number
  studioH: number
  dockState: DockLayoutState
  panes: PaneLayout
  canvasView: CanvasViewState & { rinkScale: number }
}

function floatingPaneRect(
  panes: PaneLayout,
  dockState: DockLayoutState,
  id: PaneId,
  layoutMode: PaneLayoutMode,
): PaneRect {
  if (dockState.minimized[id]) {
    const order = minimizedPaneRailOrder(dockState)
    const slot = order.indexOf(id)
    if (slot >= 0) return floatRailRect(slot)
  }
  return floatingExpandedPaneRect(panes[id], id, dockState, layoutMode)
}

function pointInsideRect(px: number, py: number, rect: PixelRect): boolean {
  return px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h
}

function pointInsideAnyPane(px: number, py: number, rects: PixelRect[]): boolean {
  return rects.some((r) => pointInsideRect(px, py, r))
}

/** Nudge a studio pixel point outside floating pane overlays. */
export function nudgeOutsidePanes(
  cx: number,
  cy: number,
  studioW: number,
  studioH: number,
  paneRects: PixelRect[],
): { x: number; y: number } {
  if (!paneRects.length || !pointInsideAnyPane(cx, cy, paneRects)) {
    return { x: cx, y: cy }
  }
  const step = 24
  const maxR = Math.max(studioW, studioH)
  for (let r = step; r <= maxR; r += step) {
    const samples = Math.max(12, Math.ceil((2 * Math.PI * r) / step))
    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2
      const px = cx + r * Math.cos(angle)
      const py = cy + r * Math.sin(angle)
      if (px < 8 || py < 8 || px > studioW - 8 || py > studioH - 8) continue
      if (!pointInsideAnyPane(px, py, paneRects)) return { x: px, y: py }
    }
  }
  return { x: cx, y: cy }
}

/** Unobscured rink canvas pixel rect (canvas-local coordinates). */
export function visibleRinkPixelRect(ctx: RinkViewportContext): PixelRect | null {
  const { canvasView, paneLayoutMode, studioW, studioH, dockState, panes } = ctx
  if (canvasView.w <= 0 || canvasView.h <= 0) return null

  if (paneLayoutMode === 'docked') {
    if (studioW <= 0 || studioH <= 0) {
      return { x: 0, y: 0, w: canvasView.w, h: canvasView.h }
    }
    const grid = resolveDockGrid(dockState, studioW, studioH)
    const canvasW = Math.max(0, studioW - grid.leftPx - grid.rightPx)
    const canvasH = Math.max(0, grid.mainH - grid.builderPx)
    return { x: 0, y: 0, w: Math.min(canvasView.w, canvasW), h: Math.min(canvasView.h, canvasH) }
  }

  return { x: 0, y: 0, w: canvasView.w, h: canvasView.h }
}

/** Unobscured pixel center in canvas coordinates (before meter conversion). */
export function visibleRinkPixelCenter(ctx: RinkViewportContext): { x: number; y: number } | null {
  const rect = visibleRinkPixelRect(ctx)
  if (!rect || rect.w <= 0 || rect.h <= 0) return null

  let cx = rect.x + rect.w / 2
  let cy = rect.y + rect.h / 2

  if (ctx.paneLayoutMode === 'floating' && ctx.studioW > 0 && ctx.studioH > 0) {
    const paneRects: PixelRect[] = (['builder', 'athlete', 'timeline', 'protocol'] as PaneId[]).map(
      (id) => floatingPaneRect(ctx.panes, ctx.dockState, id, ctx.paneLayoutMode),
    )
    const nudged = nudgeOutsidePanes(cx, cy, ctx.studioW, ctx.studioH, paneRects)
    cx = nudged.x
    cy = nudged.y
  }

  const biasY =
    rect.h > 0
      ? Math.min(RINK_TIMELINE_BIAS_PX, Math.round(rect.h * 0.09))
      : RINK_TIMELINE_BIAS_PX
  cy -= biasY

  return { x: cx, y: cy }
}

/** Rink-meter point at the unobscured viewport center. */
export function visibleRinkCenterMeters(ctx: RinkViewportContext): Point | null {
  const center = visibleRinkPixelCenter(ctx)
  if (!center) return null
  const meters = viewPxToRinkMeters(center.x, center.y, ctx.canvasView)
  return {
    x: Math.round(meters.x * 10) / 10,
    y: Math.round(meters.y * 10) / 10,
  }
}

/** Build viewport context from studio layout + canvas view stores. */
export function buildRinkViewportContext(
  layout: {
    paneLayoutMode: PaneLayoutMode
    studioW: number
    studioH: number
    dockState: DockLayoutState
    panes: PaneLayout
  },
  canvasView: CanvasViewState,
  rinkScale: number,
): RinkViewportContext {
  return {
    ...layout,
    canvasView: { ...canvasView, rinkScale },
  }
}

/** Initial pan bias helper — exported for tests. */
export { rinkCenterPanForCell }
