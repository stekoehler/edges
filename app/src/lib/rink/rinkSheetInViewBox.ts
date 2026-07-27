/** ISU rink sheet geometry mapped into an arbitrary SVG viewBox (shared Studio / Rinkside). */

import { toSvg } from './coords'
import {
  BLUE_LINE_OFFSET_M,
  CORNER_RADIUS_M,
  RINK_BOARDS_VAR,
  RINK_CENTER_VAR,
  RINK_LENGTH_M,
  RINK_QUARTER_VAR,
  RINK_WIDTH_M,
} from './sheet-geometry'

export interface RinkSheetLayout {
  scale: number
  ox: number
  oy: number
  w: number
  h: number
  corner: number
  line: number
}

export function rinkSheetLayout(width: number, height: number): RinkSheetLayout {
  const scale = Math.min(width / RINK_LENGTH_M, height / RINK_WIDTH_M)
  const w = RINK_LENGTH_M * scale
  const h = RINK_WIDTH_M * scale
  const ox = (width - w) / 2
  const oy = (height - h) / 2
  return {
    scale,
    ox,
    oy,
    w,
    h,
    corner: CORNER_RADIUS_M * scale,
    line: Math.max(1.5, 0.3 * scale),
  }
}

export function rinkVerticalLine(
  xm: number,
  width: number,
  height: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const halfW = RINK_WIDTH_M / 2
  const top = toSvg(xm, halfW, width, height)
  const bottom = toSvg(xm, -halfW, width, height)
  return { x1: top.sx, y1: top.sy, x2: bottom.sx, y2: bottom.sy }
}

export const RINK_SHEET_COLORS = {
  boards: RINK_BOARDS_VAR,
  center: RINK_CENTER_VAR,
  quarter: RINK_QUARTER_VAR,
  ice: 'var(--ice-surface)',
} as const
