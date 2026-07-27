/** Versioned coach preferences bucket (WP-B). Studio fields migrate from legacy prefs.v2. */

import type { StudioConfig } from '../studio/studioConfig'
import { normalizeStudioConfig } from '../studio/studioConfig'
import type { ComplianceOverlay } from '../types'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type ElementDurationOverrides,
} from '../studio/durationConstants'
import type { GlyphPrefOverrides, GlyphSwatchId } from '../studio/glyphRegistry'
import { GLYPH_OUTLINE_COLOR_DEFAULT } from '../studio/glyphRegistry'
import { GLYPH_GLOW_DEFAULT, GLYPH_SIZE_DEFAULT, clampGlyphScale } from '../studio/glyphs'
import {
  DEFAULT_STUDIO_SHORTCUTS,
  type StudioShortcuts,
} from '../studio/keyboardShortcuts'

export const COACH_PREFS_STORAGE_KEY = 'edges.studio.coachPrefs.v1'
export const LEGACY_STUDIO_PREFS_KEY = 'edges.studio.prefs.v2'

/** Shipped first-run glyph overrides (shape-first vocabulary, no unicode marks). */
export const SHIPPED_GLYPH_PREF_OVERRIDES: GlyphPrefOverrides = {
  spin: { symbol: '', shapeColor: 'elements', symbolColor: 'ice' },
  step: { shape: 'diamond', symbol: '' },
  expressive: { shape: 'star-6', symbol: '', shapeColor: 'elements' },
  pose: { shape: 'pentagon', symbol: '', shapeColor: 'elements' },
  annotation: {
    shape: 'square',
    symbol: '',
    shapeColor: 'annotations',
    symbolColor: 'ice',
  },
  jump: { shape: 'triangle', symbol: '', symbolColor: 'ice' },
  element: { shape: 'hexagon', symbolColor: 'ice' },
}

export function shippedGlyphPrefOverrides(): GlyphPrefOverrides {
  return structuredClone(SHIPPED_GLYPH_PREF_OVERRIDES)
}

export function glyphPrefOverridesMatchShipped(
  current: GlyphPrefOverrides,
  baseline: GlyphPrefOverrides = SHIPPED_GLYPH_PREF_OVERRIDES,
): boolean {
  return JSON.stringify(current) === JSON.stringify(baseline)
}

export const COACH_PREFS_VERSION = 1 as const

export interface CoachPrefsDocument {
  version: typeof COACH_PREFS_VERSION
  studio: StudioConfig
  durations: DurationDefaults
  elementDurations: ElementDurationOverrides
  glyphs: GlyphPrefOverrides
  glyphScale?: number
  glyphOutline?: boolean
  glyphOutlineColor?: GlyphSwatchId
  glyphGlow?: boolean
  shortcuts?: StudioShortcuts
  /** Named overlay templates — copied onto program when applied (WP-G). */
  overlayTemplates?: Record<string, ComplianceOverlay>
}

export function defaultCoachPrefsDocument(defaultStudio: StudioConfig): CoachPrefsDocument {
  return {
    version: COACH_PREFS_VERSION,
    studio: { ...defaultStudio },
    durations: { ...CANONICAL_DURATION_DEFAULTS },
    elementDurations: {},
    glyphs: shippedGlyphPrefOverrides(),
    glyphScale: GLYPH_SIZE_DEFAULT,
    glyphOutline: false,
    glyphOutlineColor: GLYPH_OUTLINE_COLOR_DEFAULT,
    glyphGlow: GLYPH_GLOW_DEFAULT,
    shortcuts: { ...DEFAULT_STUDIO_SHORTCUTS },
    overlayTemplates: {},
  }
}

function readLegacyStudioPrefs(): Partial<StudioConfig> | null {
  try {
    const raw = localStorage.getItem(LEGACY_STUDIO_PREFS_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Partial<StudioConfig>
  } catch {
    return null
  }
}

export function loadCoachPrefsDocument(defaultStudio: StudioConfig): CoachPrefsDocument {
  try {
    const raw = localStorage.getItem(COACH_PREFS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CoachPrefsDocument>
      if (parsed.version === COACH_PREFS_VERSION && parsed.studio) {
        return {
          version: COACH_PREFS_VERSION,
          studio: normalizeStudioConfig({ ...defaultStudio, ...parsed.studio }),
          durations: { ...CANONICAL_DURATION_DEFAULTS, ...parsed.durations },
          elementDurations: { ...parsed.elementDurations },
          glyphs: { ...parsed.glyphs },
          glyphScale: clampGlyphScale(parsed.glyphScale ?? GLYPH_SIZE_DEFAULT),
          glyphOutline: parsed.glyphOutline ?? false,
          glyphOutlineColor: parsed.glyphOutlineColor ?? GLYPH_OUTLINE_COLOR_DEFAULT,
          glyphGlow: parsed.glyphGlow ?? GLYPH_GLOW_DEFAULT,
          shortcuts: { ...DEFAULT_STUDIO_SHORTCUTS, ...parsed.shortcuts },
          overlayTemplates: { ...parsed.overlayTemplates },
        }
      }
    }
  } catch {
    /* migrate below */
  }

  const legacy = readLegacyStudioPrefs()
  const doc = defaultCoachPrefsDocument(defaultStudio)
  if (legacy) {
    doc.studio = normalizeStudioConfig({ ...defaultStudio, ...legacy })
  }
  saveCoachPrefsDocument(doc)
  return doc
}

export function saveCoachPrefsDocument(doc: CoachPrefsDocument): void {
  try {
    localStorage.setItem(COACH_PREFS_STORAGE_KEY, JSON.stringify(doc))
  } catch {
    /* ignore quota errors */
  }
}

export function writeCoachPrefsStudio(studio: StudioConfig): void {
  let durations: DurationDefaults = { ...CANONICAL_DURATION_DEFAULTS }
  let elementDurations: ElementDurationOverrides = {}
  let glyphs: GlyphPrefOverrides = {}
  let glyphScale = GLYPH_SIZE_DEFAULT
  let glyphOutline = false
  let glyphOutlineColor: GlyphSwatchId = GLYPH_OUTLINE_COLOR_DEFAULT
  let glyphGlow = GLYPH_GLOW_DEFAULT
  let shortcuts: StudioShortcuts = { ...DEFAULT_STUDIO_SHORTCUTS }
  let overlayTemplates: Record<string, ComplianceOverlay> = {}
  try {
    const raw = localStorage.getItem(COACH_PREFS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CoachPrefsDocument>
      if (parsed.durations) {
        durations = { ...CANONICAL_DURATION_DEFAULTS, ...parsed.durations }
      }
      if (parsed.elementDurations) {
        elementDurations = { ...parsed.elementDurations }
      }
      if (parsed.glyphs) {
        glyphs = { ...parsed.glyphs }
      }
      if (parsed.glyphScale != null) {
        glyphScale = clampGlyphScale(parsed.glyphScale)
      }
      if (parsed.glyphOutline != null) {
        glyphOutline = parsed.glyphOutline
      }
      if (parsed.glyphOutlineColor) {
        glyphOutlineColor = parsed.glyphOutlineColor
      }
      if (parsed.glyphGlow != null) {
        glyphGlow = parsed.glyphGlow
      }
      if (parsed.shortcuts) {
        shortcuts = { ...DEFAULT_STUDIO_SHORTCUTS, ...parsed.shortcuts }
      }
      if (parsed.overlayTemplates) {
        overlayTemplates = { ...parsed.overlayTemplates }
      }
    }
  } catch {
    /* use canonical durations */
  }
  saveCoachPrefsDocument({
    version: COACH_PREFS_VERSION,
    studio,
    durations,
    elementDurations,
    glyphs,
    glyphScale,
    glyphOutline,
    glyphOutlineColor,
    glyphGlow,
    shortcuts,
    overlayTemplates,
  })
}
