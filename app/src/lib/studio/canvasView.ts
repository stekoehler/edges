/** Canvas zoom — intrinsic SVG scale (crisp vectors) instead of CSS bitmap upscale. */

import { derived, writable } from 'svelte/store'
import { CROSS_INTERVAL_M, RINK_LENGTH_M, RINK_WIDTH_M } from '../rink/sheet-geometry'
import type { Point } from '../types'

export const RINK_PX_PER_M = 14
export const ZOOM_MIN = 0.35
export const ZOOM_MAX = 8

/** Target on-screen spacing between + grid marks (px). */
export const CROSS_SPACING_TARGET_PX = 56
/** Finest subdivision when zoomed in. */
export const CROSS_INTERVAL_MIN_M = 1.25

export const canvasZoom = writable(1)
export const canvasRinkScale = derived(canvasZoom, (z) => RINK_PX_PER_M * z)

export interface CanvasViewState {
  w: number
  h: number
  panX: number
  panY: number
}

export const canvasView = writable<CanvasViewState>({ w: 800, h: 600, panX: 0, panY: 0 })

/** Nudge rink center above viewport midline — ~⅓ default timeline height (232px). */
export const RINK_TIMELINE_BIAS_PX = 72

/** Pan offset so rink center sits above viewport center (timeline dock eats bottom). */
export function rinkCenterPan(
  rinkScale: number,
  viewH = 0,
): Pick<CanvasViewState, 'panX' | 'panY'> {
  return rinkCenterPanForCell(rinkScale, 0, viewH)
}

/** Pan offset from canvas **cell** dimensions (docked rink column). */
export function rinkCenterPanForCell(
  rinkScale: number,
  _cellW: number,
  cellH: number,
): Pick<CanvasViewState, 'panX' | 'panY'> {
  const biasY =
    cellH > 0
      ? Math.min(RINK_TIMELINE_BIAS_PX, Math.round(cellH * 0.09))
      : RINK_TIMELINE_BIAS_PX
  return {
    panX: -(RINK_LENGTH_M / 2) * rinkScale,
    panY: -(RINK_WIDTH_M / 2) * rinkScale - biasY,
  }
}

export function clampZoom(z: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z))
}

function zoomT(zoom: number): number {
  return Math.min(1, Math.max(0, (zoom - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN)))
}

/** Crosshair stroke opacity — ramps with zoom. */
export function crossGridOpacity(zoom: number, layer: 'off-ice' | 'on-ice' = 'off-ice'): number {
  const t = zoomT(zoom)
  if (layer === 'on-ice') return 0.2 + t * 0.45
  return 0.1 + t * 0.34
}

/** Origin cross accent opacity (always stronger than grid). */
export function crossOriginOpacity(zoom: number): number {
  return 0.5 + zoomT(zoom) * 0.45
}

/** Pick a meter interval so + marks stay ~56px apart; min 1.25 m when zoomed in. */
export function crossIntervalM(rinkScale: number): number {
  let interval = CROSS_INTERVAL_M
  while (interval * rinkScale > CROSS_SPACING_TARGET_PX * 1.35 && interval / 2 >= CROSS_INTERVAL_MIN_M) {
    interval /= 2
  }
  while (interval * rinkScale < CROSS_SPACING_TARGET_PX * 0.65) {
    interval *= 2
  }
  return interval
}

export interface MeterBounds {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
}

/** Canvas pixel position → rink meters (inverse of visibleMeterBounds origin math). */
export function viewPxToRinkMeters(
  px: number,
  py: number,
  view: CanvasViewState & { rinkScale: number },
): Point {
  const { w, h, panX, panY, rinkScale } = view
  if (w <= 0 || h <= 0 || rinkScale <= 0) {
    return { x: 0, y: 0 }
  }
  const originX = w / 2 + panX + (RINK_LENGTH_M / 2) * rinkScale
  const originY = h / 2 + panY + (RINK_WIDTH_M / 2) * rinkScale
  return {
    x: (px - originX) / rinkScale,
    y: (originY - py) / rinkScale,
  }
}

/** Visible rink-meter rectangle from canvas pan/zoom (for grid culling). */
export function visibleMeterBounds(
  view: CanvasViewState & { rinkScale: number },
  paddingM = 0,
): MeterBounds {
  const { w, h, panX, panY, rinkScale } = view
  if (w <= 0 || h <= 0 || rinkScale <= 0) {
    return { xMin: -90, xMax: 90, yMin: -90, yMax: 90 }
  }
  const originX = w / 2 + panX + (RINK_LENGTH_M / 2) * rinkScale
  const originY = h / 2 + panY + (RINK_WIDTH_M / 2) * rinkScale
  return {
    xMin: (0 - originX) / rinkScale - paddingM,
    xMax: (w - originX) / rinkScale + paddingM,
    yMax: originY / rinkScale + paddingM,
    yMin: (originY - h) / rinkScale - paddingM,
  }
}
