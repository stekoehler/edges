/**
 * Studio rink glyphs as SVG strings for coach handoff map (headless).
 */

import {
  EXPRESSIVE_MARK,
  GLYPH_SYMBOL_BULLSEYE,
  GLYPH_SYMBOL_CHAM_SPIRAL,
  GLYPH_SYMBOL_CIRCLE_LEFT_HALF,
  GLYPH_SYMBOL_CIRCLE_LOWER_HALF,
  GLYPH_SYMBOL_CIRCLE_RIGHT_HALF,
  GLYPH_SYMBOL_CIRCLE_UPPER_HALF,
  GLYPH_SYMBOL_EIGHT_POINTED_STAR,
  GLYPH_SYMBOL_FOUR_POINTED_STAR,
  GLYPH_SYMBOL_ICE_SKATE,
  GLYPH_SYMBOL_SIX_POINTED_STAR,
  GLYPH_SYMBOL_SIXTEEN_POINTED_ASTERISK,
  GLYPH_SYMBOL_SQUARE_LEFT_HALF,
  GLYPH_SYMBOL_SQUARE_LOWER_RIGHT_DIAG,
  GLYPH_SYMBOL_SQUARE_RIGHT_HALF,
  GLYPH_SYMBOL_SQUARE_UPPER_LEFT_DIAG,
  GLYPH_SYMBOL_TWELVE_POINTED_STAR,
  glyphLayoutMetrics,
  glyphShapeStroke,
  glyphSymbolStroke,
  JUMP_MARK,
  POSE_MARK,
  scaledSymbolNudge,
  scaledSymbolSize,
  SPIN_MARK,
  STEP_MARK,
} from '../studio/glyphs'
import {
  glyphShapeRenderPlan,
  glyphShapeUnitPathTransform,
  type GlyphShapePrimitive,
  type GlyphShapeStroke,
} from '../studio/glyphShapeRender'
import type { GlyphContainerShape } from '../studio/glyphShapeCatalog'
import type { GlyphSwatchId } from '../studio/glyphRegistry'
import type { GlyphSpec } from '../studio/glyphRegistry'
import { resolveHandoffCssVar } from './handoffTheme'

/**
 * Fallback palette for headless/test contexts with no live DOM — otherwise these colors are
 * read straight from the coach's actual theme (see resolveLiveSwatchHex below), so the export
 * always matches whatever's showing in Studio instead of drifting from a second, static palette.
 */
const GLYPH_SWATCH_FALLBACK_HEX: Record<GlyphSwatchId, string> = {
  ice: '#ffffff',
  text: '#1c2430',
  neutral: '#5c6b7a',
  elements: '#3d6b8c',
  path: '#2a7a78',
  annotations: '#c45c4a',
  chrome: '#2a7a78',
  tint: '#d4ebe8',
}

/** Mirrors GLYPH_SWATCHES in studio/glyphRegistry.ts — the same swatch id -> CSS var mapping. */
const GLYPH_SWATCH_CSS_VAR: Record<GlyphSwatchId, string> = {
  ice: '--ice-surface',
  text: '--text',
  neutral: '--accent-slate',
  elements: '--jump',
  path: '--path',
  annotations: '--accent-coral',
  chrome: '--accent',
  tint: '--palette-300',
}

const INK = '#1c2430'

export function handoffSwatchHex(id: GlyphSwatchId): string {
  return resolveHandoffCssVar(GLYPH_SWATCH_CSS_VAR[id]) ?? GLYPH_SWATCH_FALLBACK_HEX[id] ?? INK
}

function primitiveSvg(
  primitive: GlyphShapePrimitive,
  fill: string,
  stroke: string,
  strokeWidth: number,
): string {
  switch (primitive.kind) {
    case 'circle':
      return `<circle cx="${primitive.cx}" cy="${primitive.cy}" r="${primitive.r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`
    case 'rect':
      return `<rect x="${primitive.x}" y="${primitive.y}" width="${primitive.width}" height="${primitive.height}" rx="${primitive.rx}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`
    case 'polygon':
      return `<polygon points="${primitive.points}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`
    case 'path':
      return `<path d="${primitive.d}" fill="${fill}" fill-rule="${primitive.fillRule ?? 'nonzero'}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`
  }
}

function layerSvg(
  layer: { primitive: GlyphShapePrimitive; filled?: boolean },
  fill: string,
  shapeStroke: GlyphShapeStroke,
  preview = false,
): string {
  const filled = layer.filled !== false
  const stroke = filled
    ? shapeStroke.stroke
    : shapeStroke.stroke === 'none'
      ? fill
      : shapeStroke.stroke
  const strokeWidth = filled ? shapeStroke.width : Math.max(shapeStroke.width, preview ? 1.2 : 1.1)
  const layerFill = filled ? fill : 'none'
  return primitiveSvg(layer.primitive, layerFill, stroke, strokeWidth)
}

export const HANDOFF_GLYPH_SCALE = 1
export const HANDOFF_GLYPH_UI_SCALE = 1

/**
 * The canonical glyph marks (JUMP_MARK ▲, SPIN_MARK ↻, STEP_MARK ●, EXPRESSIVE_MARK ■,
 * POSE_MARK ▽) are Unicode symbol characters outside jsPDF's standard Helvetica encoding —
 * svg2pdf.js has no glyph for them and substitutes garbage ("odd characters"). Draw them as
 * vector shapes instead, matching the same silhouette, so they render correctly in every PDF
 * viewer regardless of font support. A coach-customized symbol (free text override) falls
 * through to text rendering below — there's no shape to draw for arbitrary text.
 */
function symbolPrimitiveSvg(symbol: string, cx: number, cy: number, sizePx: number, fill: string): string | null {
  const r = sizePx * 0.38
  const strokeW = Math.max(0.6, sizePx * 0.1)

  switch (symbol) {
    case JUMP_MARK: {
      const h = r * 1.15
      const w = r * 1.3
      return `<polygon points="${cx},${cy - h * 0.6} ${cx - w / 2},${cy + h * 0.4} ${cx + w / 2},${cy + h * 0.4}" fill="${fill}"/>`
    }
    case STEP_MARK:
      return `<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="${fill}"/>`
    case EXPRESSIVE_MARK: {
      const s = r * 1.05
      return `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" fill="${fill}"/>`
    }
    case POSE_MARK: {
      const h = r * 1.15
      const w = r * 1.3
      return `<polygon points="${cx - w / 2},${cy - h * 0.4} ${cx + w / 2},${cy - h * 0.4} ${cx},${cy + h * 0.6}" fill="none" stroke="${fill}" stroke-width="${strokeW}"/>`
    }
    case SPIN_MARK: {
      const rad = r * 0.62
      const toRad = (deg: number) => (deg * Math.PI) / 180
      const startDeg = -90
      const endDeg = 195
      const sx = cx + rad * Math.cos(toRad(startDeg))
      const sy = cy + rad * Math.sin(toRad(startDeg))
      const ex = cx + rad * Math.cos(toRad(endDeg))
      const ey = cy + rad * Math.sin(toRad(endDeg))
      const preX = cx + rad * Math.cos(toRad(endDeg - 12))
      const preY = cy + rad * Math.sin(toRad(endDeg - 12))
      const dx = ex - preX
      const dy = ey - preY
      const dLen = Math.hypot(dx, dy) || 1
      const ux = dx / dLen
      const uy = dy / dLen
      const perpX = -uy
      const perpY = ux
      const arrowLen = sizePx * 0.24
      const tipX = ex + ux * arrowLen * 0.6
      const tipY = ey + uy * arrowLen * 0.6
      const baseX = ex - ux * arrowLen * 0.4
      const baseY = ey - uy * arrowLen * 0.4
      const arrow = `${tipX},${tipY} ${baseX + perpX * arrowLen * 0.5},${baseY + perpY * arrowLen * 0.5} ${baseX - perpX * arrowLen * 0.5},${baseY - perpY * arrowLen * 0.5}`
      return `<path d="M ${sx} ${sy} A ${rad} ${rad} 0 1 1 ${ex} ${ey}" fill="none" stroke="${fill}" stroke-width="${strokeW}" stroke-linecap="round"/><polygon points="${arrow}" fill="${fill}"/>`
    }
    default:
      return null
  }
}

/**
 * Beyond the 5 canonical marks above, the symbol picker offers ~15 more Unicode glyphs (stars,
 * ice skate, cham spiral, bullseye, circle/square halves — e.g. the shipped spin default uses
 * the cham-spiral char). Each already has a matching vector CONTAINER SHAPE in
 * glyphShapeRender.ts (same visual vocabulary, two ways to use it — as a shape or as a symbol
 * overlay). Reuse that existing geometry here instead of falling through to `<text>`, which hits
 * the same jsPDF/Helvetica missing-glyph problem symbolPrimitiveSvg exists to avoid.
 */
const SYMBOL_TO_SHAPE: Partial<Record<string, GlyphContainerShape>> = {
  [GLYPH_SYMBOL_FOUR_POINTED_STAR]: 'star-4',
  [GLYPH_SYMBOL_SIX_POINTED_STAR]: 'star-6',
  [GLYPH_SYMBOL_EIGHT_POINTED_STAR]: 'star-8',
  [GLYPH_SYMBOL_TWELVE_POINTED_STAR]: 'star-12',
  [GLYPH_SYMBOL_SIXTEEN_POINTED_ASTERISK]: 'star-16',
  [GLYPH_SYMBOL_ICE_SKATE]: 'ice-skate',
  [GLYPH_SYMBOL_BULLSEYE]: 'bullseye',
  [GLYPH_SYMBOL_CHAM_SPIRAL]: 'cham-spiral',
  [GLYPH_SYMBOL_CIRCLE_LEFT_HALF]: 'circle-left-half',
  [GLYPH_SYMBOL_CIRCLE_RIGHT_HALF]: 'circle-right-half',
  [GLYPH_SYMBOL_CIRCLE_LOWER_HALF]: 'circle-lower-half',
  [GLYPH_SYMBOL_CIRCLE_UPPER_HALF]: 'circle-upper-half',
  [GLYPH_SYMBOL_SQUARE_LEFT_HALF]: 'square-left-half',
  [GLYPH_SYMBOL_SQUARE_RIGHT_HALF]: 'square-right-half',
  [GLYPH_SYMBOL_SQUARE_UPPER_LEFT_DIAG]: 'square-upper-left-diag',
  [GLYPH_SYMBOL_SQUARE_LOWER_RIGHT_DIAG]: 'square-lower-right-diag',
}

function symbolAsShapeSvg(symbol: string, cx: number, cy: number, sizePx: number, fill: string): string | null {
  const shapeId = SYMBOL_TO_SHAPE[symbol]
  if (!shapeId) return null
  const layout = { radius: sizePx * 0.5, squareHalf: sizePx * 0.5 }
  const noStroke = { stroke: 'none', width: 0 }
  const plan = glyphShapeRenderPlan(shapeId, cx, cy, layout)
  if (plan) {
    return plan.layers.map((layer) => layerSvg(layer, fill, noStroke)).join('')
  }
  const unitPath = glyphShapeUnitPathTransform(shapeId, cx, cy, layout)
  if (!unitPath) return null
  return `<g transform="${unitPath.transform}"><path d="${unitPath.d}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round"/></g>`
}

/**
 * svg2pdf.js does not reliably honor `dominant-baseline` — text comes out visibly off-center
 * vertically. Compute the baseline manually instead: a glyph's visual center sits roughly
 * 0.36×font-size above its alphabetic baseline, so nudge the baseline down by that much to
 * land the visual center at `centerY`.
 */
function centeredBaselineY(centerY: number, fontSizePx: number): number {
  return centerY + fontSizePx * 0.36
}

export function handoffGlyphMarkerSvg(
  spec: GlyphSpec,
  x: number,
  y: number,
  scale = HANDOFF_GLYPH_SCALE,
  uiScale = HANDOFF_GLYPH_UI_SCALE,
): string {
  const ghost = false
  const shapeFill = handoffSwatchHex(spec.shapeColor)
  const symbolFill = handoffSwatchHex(spec.symbolColor)
  const layout = glyphLayoutMetrics(ghost, scale, uiScale)
  // Handoff always draws a thin ice-colored outline on the glyph's container shape, regardless
  // of the coach's own Studio outline preference — a printed sheet needs that boundary to stay
  // legible against the handoff map's thicker path strokes (Stefan, 2026-08-03).
  const shapeStroke = glyphShapeStroke(ghost, scale, true, shapeFill, handoffSwatchHex('ice'))
  const symbolStroke = glyphSymbolStroke(ghost, scale, false, INK)
  const symbolNudge = scaledSymbolNudge(spec.symbol, scale, spec.shape, uiScale)
  const symbolSize = scaledSymbolSize(spec.symbol, spec.shape, ghost, scale, uiScale)
  const parts: string[] = []

  if (spec.shape === 'none' && spec.symbol) {
    const sx = x + symbolNudge.dx
    const sy = y + symbolNudge.dy
    const vector = symbolAsShapeSvg(spec.symbol, sx, sy, symbolSize, symbolFill) ?? symbolPrimitiveSvg(spec.symbol, sx, sy, symbolSize, symbolFill)
    if (vector) {
      parts.push(vector)
    } else {
      const ty = centeredBaselineY(sy, symbolSize)
      parts.push(
        `<text x="${sx}" y="${ty}" text-anchor="middle" font-size="${symbolSize}" font-weight="700" fill="${symbolFill}" font-family="Helvetica,Arial,sans-serif">${escapeXml(spec.symbol)}</text>`,
      )
    }
    return parts.join('')
  }

  if (spec.shape !== 'none') {
    const plan = glyphShapeRenderPlan(spec.shape, x, y, layout)
    if (plan) {
      for (const layer of plan.layers) {
        parts.push(layerSvg(layer, shapeFill, shapeStroke))
      }
    } else {
      const unitPath = glyphShapeUnitPathTransform(spec.shape, x, y, layout)
      if (unitPath) {
        parts.push(
          `<g transform="${unitPath.transform}"><path d="${unitPath.d}" fill="${shapeFill}" stroke="${shapeStroke.stroke}" stroke-width="${shapeStroke.width}" stroke-linejoin="round" stroke-linecap="round"/></g>`,
        )
      }
    }
  }

  if (spec.symbol) {
    const sx = x + symbolNudge.dx
    const sy = y + symbolNudge.dy
    const vector = symbolAsShapeSvg(spec.symbol, sx, sy, symbolSize, symbolFill) ?? symbolPrimitiveSvg(spec.symbol, sx, sy, symbolSize, symbolFill)
    if (vector) {
      parts.push(vector)
    } else {
      const ty = centeredBaselineY(sy, symbolSize)
      parts.push(
        `<text x="${sx}" y="${ty}" text-anchor="middle" font-size="${symbolSize}" font-weight="700" fill="${symbolFill}" stroke="${symbolStroke.stroke}" stroke-width="${symbolStroke.width}" paint-order="stroke fill" font-family="Helvetica,Arial,sans-serif">${escapeXml(spec.symbol)}</text>`,
      )
    }
  }

  return parts.join('')
}

/**
 * Order badge in map SVG space — white disc with a thin accent ring so it reads as a label,
 * not a solid blob competing with the blade path. Number in ink, manually baseline-centered
 * (see centeredBaselineY — svg2pdf.js does not honor dominant-baseline).
 */
export function handoffOrderBadgeSvg(
  bx: number,
  by: number,
  r: number,
  order: number,
  ringColor: string,
  textColor: string,
): string {
  const fontSize = order >= 10 ? r * 1.35 : r * 1.45
  const ty = centeredBaselineY(by, fontSize)
  return `<circle cx="${bx}" cy="${by}" r="${r}" fill="#ffffff" stroke="${ringColor}" stroke-width="1"/><text x="${bx}" y="${ty}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="${textColor}" font-family="Helvetica,Arial,sans-serif">${order}</text>`
}

/** Badge anchor in map SVG space. */
export function handoffOrderBadgeAnchor(
  sx: number,
  sy: number,
  order: number,
  scale = HANDOFF_GLYPH_SCALE,
  uiScale = HANDOFF_GLYPH_UI_SCALE,
): { bx: number; by: number; r: number; order: number } {
  const s = scale * uiScale
  return {
    bx: sx - 9 * s,
    by: sy - 8 * s,
    r: (order >= 10 ? 6.5 : 5.5) * s,
    order,
  }
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
