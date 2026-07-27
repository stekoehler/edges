/** Coach-local rink glyph overrides (WP-E) — persisted in coachPrefs.v1. */

import { writable, get } from 'svelte/store'

import {
  setRuntimeGlyphOverrides,
  migrateLegacyGlyphOverrides,
  GLYPH_OUTLINE_COLOR_DEFAULT,
  type GlyphOutlineSelection,
  type GlyphSwatchId,
} from '../studio/glyphRegistry'
import type { GlyphPrefOverrides, GlyphPrefPatch, RinkGlyphKind } from '../studio/glyphRegistry'
import {
  GLYPH_GLOW_DEFAULT,
  GLYPH_OUTLINE_DEFAULT,
  GLYPH_SIZE_DEFAULT,
  clampGlyphScale,
} from '../studio/glyphs'
import { DEFAULT_STUDIO_CONFIG } from '../studio/studioConfig'
import { loadCoachPrefsDocument, saveCoachPrefsDocument, shippedGlyphPrefOverrides } from './coachPrefs'

function normalizeOutlineColor(value: GlyphSwatchId | undefined): GlyphSwatchId {
  return value ?? GLYPH_OUTLINE_COLOR_DEFAULT
}

export function loadGlyphOverridesFromPrefs(): GlyphPrefOverrides {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return migrateLegacyGlyphOverrides({ ...doc.glyphs })
}

export function loadGlyphScaleFromPrefs(): number {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return clampGlyphScale(doc.glyphScale ?? GLYPH_SIZE_DEFAULT)
}

export function loadGlyphOutlineSelectionFromPrefs(): GlyphOutlineSelection {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  if (doc.glyphOutline === false || (!doc.glyphOutline && !doc.glyphOutlineColor)) {
    return 'none'
  }
  if (doc.glyphOutline) {
    return normalizeOutlineColor(doc.glyphOutlineColor)
  }
  return 'none'
}

export function loadGlyphGlowFromPrefs(): boolean {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return doc.glyphGlow ?? GLYPH_GLOW_DEFAULT
}

const initial = loadGlyphOverridesFromPrefs()
const initialScale = loadGlyphScaleFromPrefs()
const initialOutlineSelection = loadGlyphOutlineSelectionFromPrefs()
const initialGlow = loadGlyphGlowFromPrefs()
setRuntimeGlyphOverrides(initial)

export const glyphOverrides = writable<GlyphPrefOverrides>(initial)
export const glyphScale = writable<number>(initialScale)
export const glyphOutlineSelection = writable<GlyphOutlineSelection>(initialOutlineSelection)
export const glyphGlow = writable<boolean>(initialGlow)

function persistGlyphDisplayPrefs(
  nextOverrides = get(glyphOverrides),
  scale = get(glyphScale),
  outlineSelection = get(glyphOutlineSelection),
  glow = get(glyphGlow),
): void {
  const outline = outlineSelection !== 'none'
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  saveCoachPrefsDocument({
    ...doc,
    glyphs: nextOverrides,
    glyphScale: clampGlyphScale(scale),
    glyphOutline: outline,
    glyphOutlineColor:
      outlineSelection === 'none'
        ? GLYPH_OUTLINE_COLOR_DEFAULT
        : normalizeOutlineColor(outlineSelection),
    glyphGlow: glow,
  })
}

export function setGlyphOverride(kind: RinkGlyphKind, patch: GlyphPrefPatch): void {
  glyphOverrides.update((current) => {
    const cleaned = Object.fromEntries(
      Object.entries(patch).filter(([key, v]) => {
        if (key === 'symbol') return v !== undefined
        return v != null && v !== ''
      }),
    ) as GlyphPrefPatch
    const next = { ...current }
    if (Object.keys(cleaned).length === 0) delete next[kind]
    else next[kind] = cleaned
    setRuntimeGlyphOverrides(next)
    persistGlyphDisplayPrefs(next)
    return next
  })
}

export function clearGlyphOverride(kind: RinkGlyphKind): void {
  glyphOverrides.update((current) => {
    if (!(kind in current)) return current
    const next = { ...current }
    delete next[kind]
    setRuntimeGlyphOverrides(next)
    persistGlyphDisplayPrefs(next)
    return next
  })
}

export function setGlyphScale(scale: number): void {
  const next = clampGlyphScale(scale)
  glyphScale.set(next)
  persistGlyphDisplayPrefs(get(glyphOverrides), next)
}

export function setGlyphOutlineSelection(selection: GlyphOutlineSelection): void {
  glyphOutlineSelection.set(selection)
  persistGlyphDisplayPrefs(get(glyphOverrides), get(glyphScale), selection)
}

export function setGlyphGlow(glow: boolean): void {
  glyphGlow.set(glow)
  persistGlyphDisplayPrefs(get(glyphOverrides), get(glyphScale), get(glyphOutlineSelection), glow)
}

export function resetGlyphOverrides(): void {
  const next = shippedGlyphPrefOverrides()
  setRuntimeGlyphOverrides(next)
  glyphOverrides.set(next)
  glyphScale.set(GLYPH_SIZE_DEFAULT)
  glyphOutlineSelection.set('none')
  glyphGlow.set(GLYPH_GLOW_DEFAULT)
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  saveCoachPrefsDocument({
    ...doc,
    glyphs: next,
    glyphScale: GLYPH_SIZE_DEFAULT,
    glyphOutline: GLYPH_OUTLINE_DEFAULT,
    glyphOutlineColor: GLYPH_OUTLINE_COLOR_DEFAULT,
    glyphGlow: GLYPH_GLOW_DEFAULT,
  })
}

export function getGlyphOverrides(): GlyphPrefOverrides {
  return get(glyphOverrides)
}

export function getGlyphScale(): number {
  return get(glyphScale)
}

export function getGlyphOutlineSelection(): GlyphOutlineSelection {
  return get(glyphOutlineSelection)
}

export function getGlyphGlow(): boolean {
  return get(glyphGlow)
}

export function glyphOutlineEnabled(selection: GlyphOutlineSelection): boolean {
  return selection !== 'none'
}

export function glyphOutlineColorFromSelection(
  selection: GlyphOutlineSelection,
): GlyphSwatchId {
  return selection === 'none' ? GLYPH_OUTLINE_COLOR_DEFAULT : selection
}
