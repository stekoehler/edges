/** Unicode rink-map marks (see DESIGN_STUDIO.md §4). */

export const JUMP_MARK = '\u25B2' // ▲ BLACK UP-POINTING TRIANGLE
export const SPIN_MARK = '\u21BB' // ↻ CLOCKWISE OPEN CIRCLE ARROW
export const STEP_MARK = '\u25CF' // ● BLACK CIRCLE
export const EXPRESSIVE_MARK = '\u25A0' // ■ BLACK SQUARE
export const POSE_MARK = '\u25BD' // ▽ WHITE DOWN-POINTING TRIANGLE
export const ANNOTATION_MARK = '*' // asterisk

import { snapDecimal } from './decimalStep'

/** Default rink glyph scale (1 = legacy size). */
export const GLYPH_SIZE_DEFAULT = 1.25
export const GLYPH_SIZE_MIN = 0.75
export const GLYPH_SIZE_MAX = 2
export const GLYPH_SIZE_STEP = 0.05
export const GLYPH_OUTLINE_DEFAULT = false
export const GLYPH_GLOW_DEFAULT = true

export const GLYPH_SIZE_OPTIONS: { value: number; label: string }[] = Array.from(
  { length: Math.round((GLYPH_SIZE_MAX - GLYPH_SIZE_MIN) / GLYPH_SIZE_STEP) + 1 },
  (_, index) => {
    const value = GLYPH_SIZE_MIN + index * GLYPH_SIZE_STEP
    return { value, label: `${value.toFixed(2)}×` }
  },
)

export function formatGlyphScale(scale: number): string {
  return `${snapGlyphScale(scale).toFixed(2)}×`
}

/** Radius of the plain contrast ring around unicode glyphs. */
export const GLYPH_BADGE_R = 7

/** Per-glyph optical centering inside the badge (font metrics vary). */
export const GLYPH_NUDGE: Partial<Record<string, { dx: number; dy: number; size?: number }>> = {
  [JUMP_MARK]: { dx: 0, dy: 0.5, size: 11 },
  [SPIN_MARK]: { dx: 0.35, dy: 1.1, size: 12 },
  [STEP_MARK]: { dx: 0, dy: 0.4, size: 9 },
  [EXPRESSIVE_MARK]: { dx: 0, dy: 0.4, size: 9 },
  [POSE_MARK]: { dx: 0, dy: 0.6, size: 11 },
  [ANNOTATION_MARK]: { dx: 0, dy: 1.2, size: 12 },
}

const LAYOUT_BASE = {
  radius: 7,
  ghostRadius: 8,
  squareHalf: 5,
  ghostSquareHalf: 7,
  symbolOnlyFont: 11,
  inShapeFont: 8,
  ghostSymbolFont: 13,
  labelFont: 10,
  labelOffsetX: 9,
  labelOffsetY: 4,
} as const

export interface GlyphLayoutMetrics {
  radius: number
  squareHalf: number
  symbolOnlyFont: number
  inShapeFont: number
  ghostSymbolFont: number
  labelFont: number
  labelOffsetX: number
  labelOffsetY: number
}

export function snapGlyphScale(scale: number): number {
  if (!Number.isFinite(scale)) return GLYPH_SIZE_DEFAULT
  return snapDecimal(scale, GLYPH_SIZE_STEP, GLYPH_SIZE_MIN, GLYPH_SIZE_MAX)
}

export function clampGlyphScale(scale: number): number {
  return snapGlyphScale(scale)
}

export function glyphLayoutMetrics(
  ghost: boolean,
  scale = GLYPH_SIZE_DEFAULT,
  uiScale = 1,
): GlyphLayoutMetrics {
  const s = clampGlyphScale(scale) * uiScale
  return {
    radius: (ghost ? LAYOUT_BASE.ghostRadius : LAYOUT_BASE.radius) * s,
    squareHalf: (ghost ? LAYOUT_BASE.ghostSquareHalf : LAYOUT_BASE.squareHalf) * s,
    symbolOnlyFont: LAYOUT_BASE.symbolOnlyFont * s,
    inShapeFont: LAYOUT_BASE.inShapeFont * s,
    ghostSymbolFont: LAYOUT_BASE.ghostSymbolFont * s,
    labelFont: LAYOUT_BASE.labelFont * s,
    labelOffsetX: LAYOUT_BASE.labelOffsetX * s,
    labelOffsetY: LAYOUT_BASE.labelOffsetY * s,
  }
}

export function scaledSymbolNudge(
  symbol: string | undefined,
  scale = GLYPH_SIZE_DEFAULT,
): { dx: number; dy: number } {
  const nudge = symbol ? (GLYPH_NUDGE[symbol] ?? { dx: 0, dy: 0 }) : { dx: 0, dy: 0 }
  const s = clampGlyphScale(scale)
  return { dx: nudge.dx * s, dy: nudge.dy * s }
}

export function scaledSymbolSize(
  symbol: string | undefined,
  shape: string,
  ghost: boolean,
  scale = GLYPH_SIZE_DEFAULT,
  uiScale = 1,
): number {
  const metrics = glyphLayoutMetrics(ghost, scale, uiScale)
  const nudge = symbol ? GLYPH_NUDGE[symbol] : undefined
  const s = clampGlyphScale(scale) * uiScale
  if (ghost) return metrics.ghostSymbolFont
  if (nudge?.size) return nudge.size * s
  return shape === 'none' ? metrics.symbolOnlyFont : metrics.inShapeFont
}

export function glyphShapeStroke(
  ghost: boolean,
  scale: number,
  outline: boolean,
  shapeCss: string,
  outlineCss: string,
): { stroke: string; width: number } {
  if (ghost) return { stroke: shapeCss, width: 2.2 * clampGlyphScale(scale) }
  if (outline) return { stroke: outlineCss, width: 1.1 * clampGlyphScale(scale) }
  return { stroke: 'none', width: 0 }
}

export function glyphSymbolStroke(
  ghost: boolean,
  scale: number,
  outline: boolean,
  outlineCss: string,
): { stroke: string; width: number } {
  if (!outline || ghost) return { stroke: 'none', width: 0 }
  const s = clampGlyphScale(scale)
  return { stroke: outlineCss, width: 0.35 * s }
}

export interface ChapterMarkerRingMetrics {
  radius: number
  strokeWidth: number
  /** Center to outer edge of stroke — for label clearance. */
  outerRadius: number
}

/** Chapter ring hugging the glyph; shared by rink marker + label offset. */
export function chapterMarkerRingMetrics(
  scale = GLYPH_SIZE_DEFAULT,
  ghost = false,
  uiScale = 1,
): ChapterMarkerRingMetrics {
  const layout = glyphLayoutMetrics(ghost, scale, uiScale)
  const s = clampGlyphScale(scale) * uiScale
  const strokeWidth = 1.5 * s
  const radius = layout.radius + 0.65 * s + strokeWidth * 0.35
  return {
    radius,
    strokeWidth,
    outerRadius: radius + strokeWidth * 0.5,
  }
}
