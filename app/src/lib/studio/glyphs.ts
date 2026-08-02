/** Unicode rink-map marks (see DESIGN_STUDIO.md §4). */

export const JUMP_MARK = '\u25B2' // ▲ BLACK UP-POINTING TRIANGLE
export const SPIN_MARK = '\u21BB' // ↻ CLOCKWISE OPEN CIRCLE ARROW
export const STEP_MARK = '\u25CF' // ● BLACK CIRCLE
export const EXPRESSIVE_MARK = '\u25A0' // ■ BLACK SQUARE
export const POSE_MARK = '\u25BD' // ▽ WHITE DOWN-POINTING TRIANGLE
export const ANNOTATION_MARK = '*' // asterisk

/** Curated unicode marks for Settings → Glyphs symbol picker. */
export const GLYPH_SYMBOL_FOUR_POINTED_STAR = '\u2726' // ✦
export const GLYPH_SYMBOL_EIGHT_POINTED_STAR = '\u2734' // ✴
export const GLYPH_SYMBOL_SIX_POINTED_STAR = '\u2736' // ✶
export const GLYPH_SYMBOL_TWELVE_POINTED_STAR = '\u2739' // ✹
export const GLYPH_SYMBOL_SIXTEEN_POINTED_ASTERISK = '\u273A' // ✺
export const GLYPH_SYMBOL_ICE_SKATE = '\u26F8' // ⛸
export const GLYPH_SYMBOL_BULLSEYE = '\u25CE' // ◎
export const GLYPH_SYMBOL_CHAM_SPIRAL = '\uAA5C' // ꩜
export const GLYPH_SYMBOL_CIRCLE_LEFT_HALF = '\u25D0' // ◐
export const GLYPH_SYMBOL_CIRCLE_RIGHT_HALF = '\u25D1' // ◑
export const GLYPH_SYMBOL_CIRCLE_LOWER_HALF = '\u25D2' // ◒
export const GLYPH_SYMBOL_CIRCLE_UPPER_HALF = '\u25D3' // ◓
export const GLYPH_SYMBOL_SQUARE_LEFT_HALF = '\u25E7' // ◧
export const GLYPH_SYMBOL_SQUARE_RIGHT_HALF = '\u25E8' // ◨
export const GLYPH_SYMBOL_SQUARE_UPPER_LEFT_DIAG = '\u25E9' // ◩
export const GLYPH_SYMBOL_SQUARE_LOWER_RIGHT_DIAG = '\u25EA' // ◪

export interface GlyphSymbolOption {
  symbol: string
  label: string
}

/** Settings symbol picker — canonical defaults plus coach-requested marks. */
export const GLYPH_SYMBOL_OPTIONS: GlyphSymbolOption[] = [
  { symbol: JUMP_MARK, label: 'Triangle up' },
  { symbol: SPIN_MARK, label: 'Spin arrow' },
  { symbol: STEP_MARK, label: 'Filled circle' },
  { symbol: EXPRESSIVE_MARK, label: 'Filled square' },
  { symbol: POSE_MARK, label: 'Triangle down' },
  { symbol: ANNOTATION_MARK, label: 'Asterisk' },
  { symbol: GLYPH_SYMBOL_FOUR_POINTED_STAR, label: 'Four-pointed star' },
  { symbol: GLYPH_SYMBOL_EIGHT_POINTED_STAR, label: 'Eight-pointed star' },
  { symbol: GLYPH_SYMBOL_SIX_POINTED_STAR, label: 'Six-pointed star' },
  { symbol: GLYPH_SYMBOL_TWELVE_POINTED_STAR, label: 'Twelve-pointed star' },
  { symbol: GLYPH_SYMBOL_SIXTEEN_POINTED_ASTERISK, label: 'Sixteen-pointed asterisk' },
  { symbol: GLYPH_SYMBOL_ICE_SKATE, label: 'Ice skate' },
  { symbol: GLYPH_SYMBOL_BULLSEYE, label: 'Bullseye' },
  { symbol: GLYPH_SYMBOL_CHAM_SPIRAL, label: 'Cham spiral' },
  { symbol: GLYPH_SYMBOL_CIRCLE_LEFT_HALF, label: 'Circle, left half' },
  { symbol: GLYPH_SYMBOL_CIRCLE_RIGHT_HALF, label: 'Circle, right half' },
  { symbol: GLYPH_SYMBOL_CIRCLE_LOWER_HALF, label: 'Circle, lower half' },
  { symbol: GLYPH_SYMBOL_CIRCLE_UPPER_HALF, label: 'Circle, upper half' },
  { symbol: GLYPH_SYMBOL_SQUARE_LEFT_HALF, label: 'Square, left half' },
  { symbol: GLYPH_SYMBOL_SQUARE_RIGHT_HALF, label: 'Square, right half' },
  { symbol: GLYPH_SYMBOL_SQUARE_UPPER_LEFT_DIAG, label: 'Square, upper-left diag' },
  { symbol: GLYPH_SYMBOL_SQUARE_LOWER_RIGHT_DIAG, label: 'Square, lower-right diag' },
]

const GLYPH_SYMBOL_OPTION_SET = new Set(GLYPH_SYMBOL_OPTIONS.map((option) => option.symbol))

export function isGlyphSymbolOption(symbol: string | undefined): boolean {
  return Boolean(symbol && GLYPH_SYMBOL_OPTION_SET.has(symbol))
}

/** Picker options plus a legacy custom symbol when prefs predate the catalog. */
export function glyphSymbolPickerOptions(current?: string): GlyphSymbolOption[] {
  if (!current || isGlyphSymbolOption(current)) return GLYPH_SYMBOL_OPTIONS
  return [...GLYPH_SYMBOL_OPTIONS, { symbol: current, label: 'Custom' }]
}

import { snapDecimal } from './decimalStep'

/** Default rink glyph scale (1 = legacy size). */
export const GLYPH_SIZE_DEFAULT = 1
export const GLYPH_SIZE_MIN = 0.75
export const GLYPH_SIZE_MAX = 2
export const GLYPH_SIZE_STEP = 0.05
export const GLYPH_OUTLINE_DEFAULT = false
export const GLYPH_GLOW_DEFAULT = false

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
  [GLYPH_SYMBOL_FOUR_POINTED_STAR]: { dx: 0, dy: 0.5, size: 10 },
  [GLYPH_SYMBOL_EIGHT_POINTED_STAR]: { dx: 0, dy: 0.4, size: 10 },
  [GLYPH_SYMBOL_SIX_POINTED_STAR]: { dx: 0, dy: 0.4, size: 10 },
  [GLYPH_SYMBOL_TWELVE_POINTED_STAR]: { dx: 0, dy: 0.3, size: 9 },
  [GLYPH_SYMBOL_SIXTEEN_POINTED_ASTERISK]: { dx: 0, dy: 0.2, size: 9 },
  [GLYPH_SYMBOL_ICE_SKATE]: { dx: 0, dy: 0.2, size: 11 },
  [GLYPH_SYMBOL_BULLSEYE]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_CHAM_SPIRAL]: { dx: 0, dy: 0.3, size: 10 },
  [GLYPH_SYMBOL_CIRCLE_LEFT_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_CIRCLE_RIGHT_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_CIRCLE_LOWER_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_CIRCLE_UPPER_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_SQUARE_LEFT_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_SQUARE_RIGHT_HALF]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_SQUARE_UPPER_LEFT_DIAG]: { dx: 0, dy: 0.4, size: 9 },
  [GLYPH_SYMBOL_SQUARE_LOWER_RIGHT_DIAG]: { dx: 0, dy: 0.4, size: 9 },
}

const LAYOUT_BASE = {
  radius: 7,
  ghostRadius: 8,
  squareHalf: 5,
  ghostSquareHalf: 7,
  symbolOnlyFont: 11,
  inShapeFont: 10,
  ghostSymbolFont: 13,
  labelFont: 10,
  labelOffsetX: 9,
  labelOffsetY: 4,
} as const

/** Shared optical centering for unicode inside container shapes (font sits high at geometric center). */
const IN_SHAPE_SYMBOL_NUDGE = { dx: 0, dy: 0.55 } as const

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
  shape: string = 'none',
  uiScale = 1,
): { dx: number; dy: number } {
  const s = clampGlyphScale(scale) * uiScale
  if (shape !== 'none') {
    return {
      dx: IN_SHAPE_SYMBOL_NUDGE.dx * s,
      dy: IN_SHAPE_SYMBOL_NUDGE.dy * s,
    }
  }
  const nudge = symbol ? (GLYPH_NUDGE[symbol] ?? { dx: 0, dy: 0 }) : { dx: 0, dy: 0 }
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
  const s = clampGlyphScale(scale) * uiScale
  if (ghost) return metrics.ghostSymbolFont
  if (shape !== 'none') return metrics.inShapeFont
  const nudge = symbol ? GLYPH_NUDGE[symbol] : undefined
  if (nudge?.size) return nudge.size * s
  return metrics.symbolOnlyFont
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

export interface SelectionRingMetrics {
  radius: number
  strokeWidth: number
}

/**
 * Selection ring, one step further out than the chapter ring so the two never touch —
 * pass the chapter ring's outerRadius when this marker has one, else it sits just outside
 * the glyph itself.
 */
export function selectionRingMetrics(
  scale = GLYPH_SIZE_DEFAULT,
  ghost = false,
  uiScale = 1,
  chapterRingOuterRadius: number | null = null,
): SelectionRingMetrics {
  const layout = glyphLayoutMetrics(ghost, scale, uiScale)
  const s = clampGlyphScale(scale) * uiScale
  const strokeWidth = 1.75 * s
  const gap = 0.5 * s
  const innerEdge = chapterRingOuterRadius ?? layout.radius + 0.5 * s
  return {
    radius: innerEdge + gap + strokeWidth * 0.5,
    strokeWidth,
  }
}
