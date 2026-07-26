/** Data-driven rink glyph specs (WP-E) — shape container + optional unicode symbol. */

import type { MarkerGlyph } from './placement'
import {
  ANNOTATION_MARK,
  EXPRESSIVE_MARK,
  JUMP_MARK,
  POSE_MARK,
  SPIN_MARK,
  STEP_MARK,
} from './glyphs'

export type RinkGlyphKind = MarkerGlyph | 'annotation'

/** Container geometry behind an optional symbol. */
export type GlyphContainerShape =
  | 'none'
  | 'circle'
  | 'square'
  | 'triangle'
  | 'triangle-down'
  | 'diamond'
  | 'star'
  | 'pentagon'
  | 'hexagon'

/**
 * Theme-linked swatch ids (anchor / chrome names — not semantic jump/spin labels).
 * Resolved to CSS vars at render so glyphs track Appearance swatches.
 */
export type GlyphSwatchId =
  | 'ice'
  | 'text'
  | 'neutral'
  | 'elements'
  | 'path'
  | 'annotations'
  | 'chrome'
  | 'tint'

export const GLYPH_OUTLINE_COLOR_DEFAULT: GlyphSwatchId = 'text'

export type GlyphOutlineSelection = 'none' | GlyphSwatchId

export const GLYPH_SWATCHES: { id: GlyphSwatchId; label: string; cssVar: string }[] = [
  { id: 'ice', label: 'Ice', cssVar: 'var(--ice-surface)' },
  { id: 'text', label: 'Text', cssVar: 'var(--text)' },
  { id: 'neutral', label: 'Neutral', cssVar: 'var(--accent-slate)' },
  { id: 'elements', label: 'Elements', cssVar: 'var(--jump)' },
  { id: 'path', label: 'Blade', cssVar: 'var(--path)' },
  { id: 'annotations', label: 'Notes', cssVar: 'var(--accent-coral)' },
  { id: 'chrome', label: 'UI accent', cssVar: 'var(--accent)' },
  { id: 'tint', label: 'UI tint', cssVar: 'var(--palette-300)' },
]

export const GLYPH_SHAPE_OPTIONS: { id: GlyphContainerShape; label: string }[] = [
  { id: 'none', label: 'Symbol only' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'triangle-down', label: 'Triangle (down)' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'star', label: 'Star' },
  { id: 'pentagon', label: 'Pentagon' },
  { id: 'hexagon', label: 'Hexagon' },
]

const VALID_GLYPH_SHAPES = new Set<GlyphContainerShape>(GLYPH_SHAPE_OPTIONS.map((o) => o.id))

export interface GlyphSpec {
  shape: GlyphContainerShape
  /** Optional unicode mark — omitted when shape alone carries the glyph. */
  symbol?: string
  shapeColor: GlyphSwatchId
  symbolColor: GlyphSwatchId
}

export interface GlyphPrefPatch {
  shape?: GlyphContainerShape
  /** Set to '' to hide symbol; omit key to keep canonical. */
  symbol?: string
  shapeColor?: GlyphSwatchId
  symbolColor?: GlyphSwatchId
}

export type GlyphPrefOverrides = Partial<Record<RinkGlyphKind, GlyphPrefPatch>>

export const CANONICAL_GLYPH_SPECS: Record<RinkGlyphKind, GlyphSpec> = {
  jump: {
    shape: 'none',
    symbol: JUMP_MARK,
    shapeColor: 'elements',
    symbolColor: 'elements',
  },
  spin: {
    shape: 'circle',
    symbol: SPIN_MARK,
    shapeColor: 'ice',
    symbolColor: 'path',
  },
  step: {
    shape: 'circle',
    symbol: STEP_MARK,
    shapeColor: 'path',
    symbolColor: 'text',
  },
  expressive: {
    shape: 'square',
    symbol: EXPRESSIVE_MARK,
    shapeColor: 'path',
    symbolColor: 'text',
  },
  pose: {
    shape: 'circle',
    symbol: POSE_MARK,
    shapeColor: 'ice',
    symbolColor: 'text',
  },
  element: {
    shape: 'circle',
    shapeColor: 'elements',
    symbolColor: 'text',
  },
  annotation: {
    shape: 'circle',
    symbol: ANNOTATION_MARK,
    shapeColor: 'ice',
    symbolColor: 'annotations',
  },
}

export const GLYPH_KIND_LABELS: Record<RinkGlyphKind, string> = {
  jump: 'Jump',
  spin: 'Spin',
  step: 'Step / movement',
  expressive: 'Expressive',
  pose: 'Pose',
  element: 'Generic element',
  annotation: 'Annotation',
}

const LEGACY_CSS_TO_SWATCH: Record<string, GlyphSwatchId> = {
  'var(--jump)': 'elements',
  'var(--spin)': 'neutral',
  'var(--accent-sage)': 'path',
  'var(--accent-forest)': 'path',
  'var(--edge)': 'neutral',
  'var(--accent-coral)': 'annotations',
  'var(--ink)': 'text',
  'var(--ice-surface)': 'ice',
  'var(--path)': 'path',
  'var(--accent)': 'chrome',
}

let runtimeGlyphOverrides: GlyphPrefOverrides = {}

export function glyphSwatchCssVar(id: GlyphSwatchId): string {
  return GLYPH_SWATCHES.find((s) => s.id === id)?.cssVar ?? 'var(--text)'
}

export function setRuntimeGlyphOverrides(next: GlyphPrefOverrides): void {
  runtimeGlyphOverrides = { ...next }
}

/** Migrate WP-E v1 overrides (`color` / `glyphChar`) to shape + swatch model. */
export function migrateLegacyGlyphOverrides(raw: GlyphPrefOverrides): GlyphPrefOverrides {
  const next: GlyphPrefOverrides = {}
  for (const [kind, patch] of Object.entries(raw) as [RinkGlyphKind, GlyphPrefPatch][]) {
    if (!patch) continue
    const legacy = patch as GlyphPrefPatch & { color?: string; glyphChar?: string }
    const migrated: GlyphPrefPatch = {}
    if (patch.shape) migrated.shape = patch.shape
    if (patch.symbol !== undefined) migrated.symbol = patch.symbol
    if (patch.shapeColor) migrated.shapeColor = patch.shapeColor
    if (patch.symbolColor) migrated.symbolColor = patch.symbolColor
    if (legacy.color) {
      const swatch = LEGACY_CSS_TO_SWATCH[legacy.color] ?? 'text'
      migrated.shapeColor = swatch
      migrated.symbolColor = swatch
    }
    if (legacy.glyphChar !== undefined) migrated.symbol = legacy.glyphChar
    if (Object.keys(migrated).length > 0) next[kind] = migrated
  }
  return next
}

export function resolveGlyphSpec(
  kind: RinkGlyphKind,
  overrides: GlyphPrefOverrides = runtimeGlyphOverrides,
): GlyphSpec {
  const base = CANONICAL_GLYPH_SPECS[kind]
  const patch = overrides[kind]
  if (!patch) return { ...base }
  return {
    ...base,
    shape:
      patch.shape && VALID_GLYPH_SHAPES.has(patch.shape) ? patch.shape : base.shape,
    symbol: patch.symbol !== undefined ? patch.symbol || undefined : base.symbol,
    shapeColor: patch.shapeColor ?? base.shapeColor,
    symbolColor: patch.symbolColor ?? base.symbolColor,
  }
}

export function glyphPrefDiff(
  kind: RinkGlyphKind,
  resolved: GlyphSpec,
): GlyphPrefPatch | undefined {
  const base = CANONICAL_GLYPH_SPECS[kind]
  const patch: GlyphPrefPatch = {}
  if (resolved.shape !== base.shape) patch.shape = resolved.shape
  const baseSym = base.symbol ?? ''
  const resolvedSym = resolved.symbol ?? ''
  if (resolvedSym !== baseSym) patch.symbol = resolvedSym
  if (resolved.shapeColor !== base.shapeColor) patch.shapeColor = resolved.shapeColor
  if (resolved.symbolColor !== base.symbolColor) patch.symbolColor = resolved.symbolColor
  return Object.keys(patch).length > 0 ? patch : undefined
}

export function glyphPrefsAtDefaults(current: GlyphPrefOverrides): boolean {
  return Object.keys(current).length === 0
}
