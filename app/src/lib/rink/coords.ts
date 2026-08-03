import type { CubicSegment, Point, ProgramEvent } from '../types'
import { cubicPoint } from '../studio/pathMetrics'
import { RINK_LENGTH_M, RINK_WIDTH_M } from './sheet-geometry'

/** Rink: 60×30m, origin at center. SVG y increases downward. */
export const RINK_W = RINK_LENGTH_M
export const RINK_H = RINK_WIDTH_M

export function toSvg(x: number, y: number, width: number, height: number): { sx: number; sy: number } {
  const scale = Math.min(width / RINK_W, height / RINK_H)
  const ox = (width - RINK_W * scale) / 2
  const oy = (height - RINK_H * scale) / 2
  return {
    sx: ox + (x + RINK_W / 2) * scale,
    sy: oy + (RINK_H / 2 - y) * scale,
  }
}

export function fromSvg(sx: number, sy: number, width: number, height: number): Point {
  const scale = Math.min(width / RINK_W, height / RINK_H)
  const ox = (width - RINK_W * scale) / 2
  const oy = (height - RINK_H * scale) / 2
  return {
    x: (sx - ox) / scale - RINK_W / 2,
    y: RINK_H / 2 - (sy - oy) / scale,
  }
}

export function pathToSvgD(
  event: ProgramEvent,
  width: number,
  height: number,
): string | null {
  if (event.pathCurve?.kind === 'bezier' && event.pathCurve.segments.length) {
    const parts: string[] = []
    for (const seg of event.pathCurve.segments) {
      const p0 = toSvg(seg.p0.x, seg.p0.y, width, height)
      const p1 = toSvg(seg.p1.x, seg.p1.y, width, height)
      const p2 = toSvg(seg.p2.x, seg.p2.y, width, height)
      const p3 = toSvg(seg.p3.x, seg.p3.y, width, height)
      if (!parts.length) parts.push(`M ${p0.sx} ${p0.sy}`)
      parts.push(`C ${p1.sx} ${p1.sy} ${p2.sx} ${p2.sy} ${p3.sx} ${p3.sy}`)
    }
    return parts.join(' ')
  }
  if (!event.path?.length) return null
  return event.path
    .map((p, i) => {
      const { sx, sy } = toSvg(p.x, p.y, width, height)
      return `${i === 0 ? 'M' : 'L'} ${sx} ${sy}`
    })
    .join(' ')
}

export function cubicBezierLengthSvg(
  seg: CubicSegment,
  width: number,
  height: number,
  steps = 28,
): number {
  const p0svg = toSvg(seg.p0.x, seg.p0.y, width, height)
  let prev = p0svg
  let len = 0
  for (let i = 1; i <= steps; i++) {
    const p = cubicPoint(seg, i / steps)
    const svg = toSvg(p.x, p.y, width, height)
    len += Math.hypot(svg.sx - prev.sx, svg.sy - prev.sy)
    prev = svg
  }
  return len
}

export function pathCurveLengthSvg(segments: CubicSegment[], width: number, height: number): number {
  return segments.reduce((sum, seg) => sum + cubicBezierLengthSvg(seg, width, height), 0)
}

export function eventColor(kind: string, hasElement: boolean): string {
  if (hasElement) return 'var(--jump)'
  if (kind === 'theatrical') return 'var(--ember)'
  if (kind === 'transition' || kind === 'step') return 'var(--edge)'
  return 'var(--step)'
}
