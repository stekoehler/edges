/** UI density presets — typography + geometry scale multiplier. */

export type UiScale = 'default' | 'large'

/** Tunable — lock after visual QA (target 1.30–1.40). */
export const UI_SCALE_LARGE = 1.35

const GLYPH_SCALE_DEFAULT = 1.25
const GLYPH_SCALE_LARGE_UI = 1.0

export function uiScaleMultiplier(scale: UiScale): number {
  return scale === 'large' ? UI_SCALE_LARGE : 1
}

export function recommendedGlyphScaleForUiScale(scale: UiScale): number {
  return scale === 'large' ? GLYPH_SCALE_LARGE_UI : GLYPH_SCALE_DEFAULT
}

export function applyUiScaleToDocument(scale: UiScale): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.uiScale = scale
}

/** Read computed --ui-scale from document (for canvas/SVG). */
export function readUiScaleMultiplierFromDocument(): number {
  if (typeof document === 'undefined') return 1
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim()
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}
