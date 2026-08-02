/** Direction chevrons along blade paths (rink display). */

import type { CubicSegment, Point, ProgramEvent } from '../types'
import { cubicBezierLengthM, cubicPoint } from './pathMetrics'

/** Spacing between direction markers along a path (meters on ice). */
export const PATH_DIRECTION_MARKER_SPACING_M = 3

/**
 * Skip a marker landing this close to either path endpoint — the arrow-spacing math can
 * coincidentally place one almost exactly on top of the element's own glyph at that end,
 * where it visually merges with the glyph mark (worst on jump triangles, similar size/color).
 */
const ENDPOINT_CLEARANCE_M = 1.2

export interface PathDirectionMarker {
  x: number
  y: number
  /** Tangent angle in rink coordinates (x right, y up). */
  angleRad: number
}

function densePointsAlongPolyline(points: Point[], stepM = 0.4): Point[] {
  if (points.length < 2) return [...points]
  const dense: Point[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    const steps = Math.max(1, Math.ceil(len / stepM))
    for (let s = 1; s <= steps; s++) {
      const t = s / steps
      dense.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      })
    }
  }
  return dense
}

function densePointsAlongBezier(segments: CubicSegment[], stepM = 0.4): Point[] {
  const dense: Point[] = []
  for (const seg of segments) {
    const steps = Math.max(2, Math.ceil(cubicBezierLengthM(seg) / stepM))
    for (let i = 0; i <= steps; i++) {
      const p = cubicPoint(seg, i / steps)
      if (
        dense.length &&
        Math.hypot(p.x - dense[dense.length - 1].x, p.y - dense[dense.length - 1].y) < 1e-6
      ) {
        continue
      }
      dense.push(p)
    }
  }
  return dense
}

function markersFromDensePoints(
  points: Point[],
  spacingM: number,
): PathDirectionMarker[] {
  if (points.length < 2) return []
  const start = points[0]
  const end = points[points.length - 1]
  const markers: PathDirectionMarker[] = []
  let walked = 0
  let nextAt = spacingM
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const segLen = Math.hypot(b.x - a.x, b.y - a.y)
    if (segLen <= 0) continue
    const segStart = walked
    walked += segLen
    while (nextAt <= walked) {
      const along = nextAt - segStart
      const t = along / segLen
      const x = a.x + (b.x - a.x) * t
      const y = a.y + (b.y - a.y) * t
      const nearStart = Math.hypot(x - start.x, y - start.y) < ENDPOINT_CLEARANCE_M
      const nearEnd = Math.hypot(x - end.x, y - end.y) < ENDPOINT_CLEARANCE_M
      if (!nearStart && !nearEnd) {
        markers.push({ x, y, angleRad: Math.atan2(b.y - a.y, b.x - a.x) })
      }
      nextAt += spacingM
    }
  }
  return markers
}

export function pathDirectionMarkersForEvent(
  event: ProgramEvent,
  spacingM = PATH_DIRECTION_MARKER_SPACING_M,
): PathDirectionMarker[] {
  if (event.pathCurve?.segments?.length) {
    return markersFromDensePoints(
      densePointsAlongBezier(event.pathCurve.segments),
      spacingM,
    )
  }
  if (event.path && event.path.length > 1) {
    return markersFromDensePoints(densePointsAlongPolyline(event.path), spacingM)
  }
  return []
}
