/** Rink marker size vs canvas zoom — coupling exponent keeps glyphs readable when zoomed in. */

import { snapDecimal } from './decimalStep'
import { clampZoom } from './canvasView'

export const RINK_MARKER_ZOOM_COUPLING_MIN = 0
export const RINK_MARKER_ZOOM_COUPLING_MAX = 1
export const RINK_MARKER_ZOOM_COUPLING_STEP = 0.1
export const RINK_MARKER_ZOOM_COUPLING_DEFAULT = 0.3

export function snapRinkMarkerZoomCoupling(value: number): number {
  if (!Number.isFinite(value)) return RINK_MARKER_ZOOM_COUPLING_DEFAULT
  return snapDecimal(
    value,
    RINK_MARKER_ZOOM_COUPLING_STEP,
    RINK_MARKER_ZOOM_COUPLING_MIN,
    RINK_MARKER_ZOOM_COUPLING_MAX,
  )
}

export function formatRinkMarkerZoomCoupling(value: number): string {
  return snapRinkMarkerZoomCoupling(value).toFixed(1)
}

/** Multiplier for glyph scale + label font-size on the program map. */
export function rinkMarkerZoomMultiplier(zoom: number, coupling: number): number {
  const exponent = snapRinkMarkerZoomCoupling(coupling)
  if (exponent <= 0) return 1
  return Math.pow(clampZoom(zoom), exponent)
}
