/**
 * Studio rink glyphs as SVG strings for coach handoff map (headless).
 */

import {
  glyphLayoutMetrics,
  glyphShapeStroke,
  glyphSymbolStroke,
  scaledSymbolNudge,
  scaledSymbolSize,
} from '../studio/glyphs'
import {
  glyphShapeRenderPlan,
  glyphShapeUnitPathTransform,
  type GlyphShapePrimitive,
  type GlyphShapeStroke,
} from '../studio/glyphShapeRender'
import type { GlyphSwatchId } from '../studio/glyphRegistry'
import type { GlyphSpec } from '../studio/glyphRegistry'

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

function resolveLiveSwatchHex(id: GlyphSwatchId): string | null {
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return null
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(GLYPH_SWATCH_CSS_VAR[id])
    .trim()
  return value || null
}

export function handoffSwatchHex(id: GlyphSwatchId): string {
  return resolveLiveSwatchHex(id) ?? GLYPH_SWATCH_FALLBACK_HEX[id] ?? INK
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
  const shapeStroke = glyphShapeStroke(ghost, scale, false, shapeFill, INK)
  const symbolStroke = glyphSymbolStroke(ghost, scale, false, INK)
  const symbolNudge = scaledSymbolNudge(spec.symbol, scale, spec.shape, uiScale)
  const symbolSize = scaledSymbolSize(spec.symbol, spec.shape, ghost, scale, uiScale)
  const parts: string[] = []

  if (spec.shape === 'none' && spec.symbol) {
    const ty = centeredBaselineY(y + symbolNudge.dy, symbolSize)
    parts.push(
      `<text x="${x + symbolNudge.dx}" y="${ty}" text-anchor="middle" font-size="${symbolSize}" font-weight="700" fill="${symbolFill}" font-family="Helvetica,Arial,sans-serif">${escapeXml(spec.symbol)}</text>`,
    )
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
    const ty = centeredBaselineY(y + symbolNudge.dy, symbolSize)
    parts.push(
      `<text x="${x + symbolNudge.dx}" y="${ty}" text-anchor="middle" font-size="${symbolSize}" font-weight="700" fill="${symbolFill}" stroke="${symbolStroke.stroke}" stroke-width="${symbolStroke.width}" paint-order="stroke fill" font-family="Helvetica,Arial,sans-serif">${escapeXml(spec.symbol)}</text>`,
    )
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
