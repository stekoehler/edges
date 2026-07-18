/** Path length + glide-time estimates (meters on ice). */

import type { CubicSegment, Point, ProgramEvent } from '../types'

/** Typical singles glide between elements — approximate, not element-specific. */
export const DEFAULT_GLIDE_SPEED_MPS = 5.5

export function cubicPoint(seg: CubicSegment, t: number): Point {
  const u = 1 - t
  const tt = t * t
  const uu = u * u
  const uuu = uu * u
  const ttt = tt * t
  return {
    x: uuu * seg.p0.x + 3 * uu * t * seg.p1.x + 3 * u * tt * seg.p2.x + ttt * seg.p3.x,
    y: uuu * seg.p0.y + 3 * uu * t * seg.p1.y + 3 * u * tt * seg.p2.y + ttt * seg.p3.y,
  }
}

export function cubicBezierLengthM(seg: CubicSegment, steps = 28): number {
  let len = 0
  let prev = seg.p0
  for (let i = 1; i <= steps; i++) {
    const p = cubicPoint(seg, i / steps)
    len += Math.hypot(p.x - prev.x, p.y - prev.y)
    prev = p
  }
  return len
}

export function polylineLengthM(points: Point[]): number {
  let len = 0
  for (let i = 1; i < points.length; i++) {
    len += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)
  }
  return len
}

export function pathCurveLengthM(segments: CubicSegment[]): number {
  return segments.reduce((sum, seg) => sum + cubicBezierLengthM(seg), 0)
}

export function eventPathLengthM(event: ProgramEvent): number | null {
  if (event.pathCurve?.segments?.length) {
    return pathCurveLengthM(event.pathCurve.segments)
  }
  if (event.path?.length && event.path.length > 1) {
    return polylineLengthM(event.path)
  }
  if (event.path?.length === 1) return 0
  return null
}

export function estimateGlideDurationSec(lengthM: number, speedMps = DEFAULT_GLIDE_SPEED_MPS): number {
  if (lengthM <= 0 || speedMps <= 0) return 0
  return lengthM / speedMps
}

export interface PathMetrics {
  lengthM: number
  durationSec: number
}

export function pathMetrics(
  lengthM: number | null,
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): PathMetrics | null {
  if (lengthM == null || lengthM <= 0) return null
  return {
    lengthM,
    durationSec: estimateGlideDurationSec(lengthM, speedMps),
  }
}

export function eventPathMetrics(
  event: ProgramEvent,
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): PathMetrics | null {
  return pathMetrics(eventPathLengthM(event), speedMps)
}

export function formatPathMetrics(m: PathMetrics): string {
  return `${m.lengthM.toFixed(1)} m · ~${m.durationSec.toFixed(1)} s`
}

export function formatPathMetricsHint(speedMps = DEFAULT_GLIDE_SPEED_MPS): string {
  return `Glide estimate at ${speedMps.toFixed(1)} m/s`
}
