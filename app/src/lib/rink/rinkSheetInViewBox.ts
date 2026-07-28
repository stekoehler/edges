/** ISU rink sheet geometry mapped into an arbitrary SVG viewBox (shared Studio / Rinkside). */

import { toSvg } from './coords'
import type { RinkMarkingsResolved } from './rinkMarkings'
import {
  CORNER_RADIUS_M,
  RINK_BOARDS_VAR,
  RINK_CENTER_VAR,
  RINK_LENGTH_M,
  RINK_QUARTER_VAR,
  RINK_WIDTH_M,
  verticalLineMarkingExtents,
  verticalLineRinkExtents,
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

export interface RinkMarkingColors {
  boards: string
  center: string
  quarter: string
  goal: string
  faceoff: string
  ice: string
}

export interface RinkIceClipRect {
  x: number
  y: number
  width: number
  height: number
  rx: number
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

export function rinkMarkingClipRectFromSheet(sheet: RinkSheetLayout): RinkIceClipRect {
  const insetPx = sheet.line
  return {
    x: sheet.ox + insetPx,
    y: sheet.oy + insetPx,
    width: sheet.w - 2 * insetPx,
    height: sheet.h - 2 * insetPx,
    rx: Math.max(0, sheet.corner - insetPx),
  }
}

export function rinkMarkingClipRectFromPx(px: {
  w: number
  h: number
  corner: number
  line: number
}, _scale: number): RinkIceClipRect {
  const insetPx = px.line
  return {
    x: insetPx,
    y: insetPx,
    width: px.w - 2 * insetPx,
    height: px.h - 2 * insetPx,
    rx: Math.max(0, px.corner - insetPx),
  }
}

/** @deprecated Use rinkMarkingClipRectFromSheet — kept for call-site clarity. */
export function rinkIceClipRectFromSheet(sheet: RinkSheetLayout): RinkIceClipRect {
  return rinkMarkingClipRectFromSheet(sheet)
}

export function rinkIceClipPathDef(id: string, rect: RinkIceClipRect): string {
  return `<clipPath id="${id}"><rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" rx="${rect.rx}"/></clipPath>`
}

export type RinkVerticalLineClip = 'full' | 'edge' | 'marking'

export function rinkVerticalLine(
  xm: number,
  width: number,
  height: number,
  clip: RinkVerticalLineClip = 'full',
): { x1: number; y1: number; x2: number; y2: number } {
  const { ymin, ymax } =
    clip === 'marking'
      ? verticalLineMarkingExtents(xm)
      : clip === 'edge'
        ? verticalLineRinkExtents(xm)
        : { ymin: -RINK_WIDTH_M / 2, ymax: RINK_WIDTH_M / 2 }
  const top = toSvg(xm, ymax, width, height)
  const bottom = toSvg(xm, ymin, width, height)
  return { x1: top.sx, y1: top.sy, x2: bottom.sx, y2: bottom.sy }
}

function circlePx(
  cx: number,
  cy: number,
  radiusM: number,
  width: number,
  height: number,
): { cx: number; cy: number; r: number } {
  const center = toSvg(cx, cy, width, height)
  const edge = toSvg(cx + radiusM, cy, width, height)
  return {
    cx: center.sx,
    cy: center.sy,
    r: Math.abs(edge.sx - center.sx),
  }
}

export function renderHockeyMarkingsSvg(
  markings: RinkMarkingsResolved,
  width: number,
  height: number,
  lineWidth: number,
  colors: Pick<RinkMarkingColors, 'goal' | 'faceoff'>,
  clipId = 'rink-hockey-clip',
): string[] {
  if (!markings.showHockeyOverlay || markings.goalLineOffsetM == null) return []

  const sheet = rinkSheetLayout(width, height)
  const clip = rinkMarkingClipRectFromSheet(sheet)
  const parts: string[] = []
  parts.push(`<defs>${rinkIceClipPathDef(clipId, clip)}</defs>`)
  parts.push(`<g clip-path="url(#${clipId})">`)

  for (const xm of [-markings.goalLineOffsetM, markings.goalLineOffsetM] as const) {
    const line = rinkVerticalLine(xm, width, height, 'marking')
    parts.push(
      `<line x1="${line.x1}" y1="${line.y1}" x2="${line.x2}" y2="${line.y2}" stroke="${colors.goal}" stroke-width="${lineWidth}" opacity="0.85"/>`,
    )
  }

  if (markings.centerCircleRadiusM != null) {
    const c = circlePx(0, 0, markings.centerCircleRadiusM, width, height)
    parts.push(
      `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="none" stroke="${colors.faceoff}" stroke-width="${lineWidth}" opacity="0.5"/>`,
    )
    const dot = circlePx(0, 0, markings.faceOffDotRadiusM, width, height)
    parts.push(`<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${colors.faceoff}"/>`)
  }

  if (markings.endZoneCircleRadiusM != null) {
    for (const center of markings.endZoneCircleCenters) {
      const c = circlePx(center.x, center.y, markings.endZoneCircleRadiusM, width, height)
      parts.push(
        `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="none" stroke="${colors.goal}" stroke-width="${lineWidth}" opacity="0.5"/>`,
      )
      const dot = circlePx(center.x, center.y, markings.faceOffDotRadiusM, width, height)
      parts.push(`<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${colors.goal}"/>`)
    }
  }

  parts.push('</g>')
  return parts
}

export const RINK_SHEET_COLORS = {
  boards: RINK_BOARDS_VAR,
  center: RINK_CENTER_VAR,
  quarter: RINK_QUARTER_VAR,
  goal: 'var(--rink-goal)',
  faceoff: 'var(--rink-faceoff)',
  ice: 'var(--ice-surface)',
} as const
