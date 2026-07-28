/** ISU figure skating sheet geometry (60 × 30 m, origin at center). */

export const RINK_LENGTH_M = 60
export const RINK_WIDTH_M = 30
/** Board corner radius per ISU rink specification. */
export const CORNER_RADIUS_M = 8
/** Center (red) and blue line width on ice. */
export const MARKING_LINE_WIDTH_M = 0.3
/** Blue lines: 15 m from each end along the long axis → ±15 m from center. */
export const BLUE_LINE_OFFSET_M = 15
export const CROSS_INTERVAL_M = 5

/**
 * Y extent (rink meters) for a vertical line at `xm` clipped to the rounded sheet boundary.
 * Long axis = x, short axis = y.
 */
export function verticalLineRinkExtents(xm: number): { ymin: number; ymax: number } {
  const halfLength = RINK_LENGTH_M / 2
  const halfWidth = RINK_WIDTH_M / 2
  const r = CORNER_RADIUS_M
  const ax = Math.abs(xm)

  if (ax <= halfLength - r) {
    return { ymin: -halfWidth, ymax: halfWidth }
  }
  if (ax >= halfLength) {
    return { ymin: 0, ymax: 0 }
  }

  const dx = ax - (halfLength - r)
  const dy = Math.sqrt(r * r - dx * dx)
  const straight = halfWidth - r
  return { ymin: -(straight + dy), ymax: straight + dy }
}

/** Vertical line ends at the board inner edge (flush with boards stroke). */
export function verticalLineMarkingExtents(xm: number): { ymin: number; ymax: number } {
  const edge = verticalLineRinkExtents(xm)
  const ymax = Math.max(0, edge.ymax - MARKING_LINE_WIDTH_M)
  return { ymin: -ymax, ymax }
}

/** Rink line colors — CSS variables resolved in RinkSheet. */
export const RINK_CENTER_VAR = 'var(--rink-center)'
export const RINK_QUARTER_VAR = 'var(--rink-quarter)'
export const RINK_BOARDS_VAR = 'var(--rink-boards)'

export function rinkPx(scale: number) {
  return {
    w: RINK_LENGTH_M * scale,
    h: RINK_WIDTH_M * scale,
    corner: CORNER_RADIUS_M * scale,
    line: Math.max(2, MARKING_LINE_WIDTH_M * scale),
  }
}

/** Rink meters → SVG px (origin at sheet centre). */
export function toSheetPx(xm: number, ym: number, scale: number) {
  const { w, h } = rinkPx(scale)
  return {
    x: w / 2 + xm * scale,
    y: h / 2 - ym * scale,
  }
}
