/** Rink glyph container shape catalog — ids, labels, picker metadata. */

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
  | 'star-4'
  | 'star-6'
  | 'star-8'
  | 'star-12'
  | 'star-16'
  | 'bullseye'
  | 'circle-left-half'
  | 'circle-right-half'
  | 'circle-lower-half'
  | 'circle-upper-half'
  | 'square-left-half'
  | 'square-right-half'
  | 'square-upper-left-diag'
  | 'square-lower-right-diag'
  | 'ice-skate'
  | 'cham-spiral'
  | 'circle-x'
  | 'square-frame'
  | 'lightning'
  | 'teardrop'
  | 'heart'
  | 'cross'
  | 'spin'
  | 'arrow-up'
  | 'arrow-right'
  | 'arrow-down'
  | 'arrow-left'

export interface GlyphShapeOption {
  id: GlyphContainerShape
  label: string
}

export const GLYPH_SHAPE_OPTIONS: GlyphShapeOption[] = [
  { id: 'none', label: 'Symbol only' },
  { id: 'circle', label: 'Circle' },
  { id: 'square', label: 'Square' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'triangle-down', label: 'Triangle (down)' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'star', label: 'Star (5)' },
  { id: 'pentagon', label: 'Pentagon' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'star-4', label: 'Star (4)' },
  { id: 'star-6', label: 'Star (6)' },
  { id: 'star-8', label: 'Star (8)' },
  { id: 'star-12', label: 'Star (12)' },
  { id: 'star-16', label: 'Star (16)' },
  { id: 'bullseye', label: 'Bullseye' },
  { id: 'circle-left-half', label: 'Circle, left half' },
  { id: 'circle-right-half', label: 'Circle, right half' },
  { id: 'circle-lower-half', label: 'Circle, lower half' },
  { id: 'circle-upper-half', label: 'Circle, upper half' },
  { id: 'square-left-half', label: 'Square, left half' },
  { id: 'square-right-half', label: 'Square, right half' },
  { id: 'square-upper-left-diag', label: 'Square, upper-left diag' },
  { id: 'square-lower-right-diag', label: 'Square, lower-right diag' },
  { id: 'ice-skate', label: 'Ice skate' },
  { id: 'cham-spiral', label: 'Cham spiral' },
  { id: 'circle-x', label: 'Circle X' },
  { id: 'square-frame', label: 'Square frame' },
  { id: 'lightning', label: 'Lightning' },
  { id: 'teardrop', label: 'Teardrop' },
  { id: 'heart', label: 'Heart' },
  { id: 'cross', label: 'Cross' },
  { id: 'spin', label: 'Spin' },
  { id: 'arrow-up', label: 'Arrow up' },
  { id: 'arrow-right', label: 'Arrow right' },
  { id: 'arrow-down', label: 'Arrow down' },
  { id: 'arrow-left', label: 'Arrow left' },
]

const GLYPH_SHAPE_OPTION_SET = new Set<GlyphContainerShape>(
  GLYPH_SHAPE_OPTIONS.map((option) => option.id),
)

export function isGlyphContainerShape(id: string): id is GlyphContainerShape {
  return GLYPH_SHAPE_OPTION_SET.has(id as GlyphContainerShape)
}

/** Picker options; unknown stored ids appear as Custom for forward-compat reads. */
export function glyphShapePickerOptions(current?: GlyphContainerShape): GlyphShapeOption[] {
  if (!current || isGlyphContainerShape(current)) return GLYPH_SHAPE_OPTIONS
  return [...GLYPH_SHAPE_OPTIONS, { id: current, label: 'Custom' }]
}

export const VALID_GLYPH_SHAPES = GLYPH_SHAPE_OPTION_SET
