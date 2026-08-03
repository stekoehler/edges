/** WP-B — coach preferences bucket, registry, and section reset. */

import { get } from 'svelte/store'

import { athleteProfile, setAthleteProfile } from '../src/lib/document/domains/athleteStore'
import {
  loadCoachPrefsDocument,
  writeCoachPrefsStudio,
} from '../src/lib/preferences/coachPrefs'
import { PREFERENCE_REGISTRY, preferenceIds } from '../src/lib/preferences/registry'
import {
  athletePlanningAtDefaults,
  layoutSectionAtDefaults,
  glyphsSectionAtDefaults,
  personalizationSectionAtDefaults,
  resetPreferencesSection,
  studioSectionAtDefaults,
  timelineSectionAtDefaults,
} from '../src/lib/preferences/reset'
import { CANONICAL_DURATION_DEFAULTS } from '../src/lib/studio/durationDefaults'
import { DEFAULT_STUDIO_CONFIG, setStudioConfig } from '../src/lib/studio/studioConfig'
import type { AthleteProfile } from '../src/lib/types-athlete'
import {
  setElementDurationOverride,
  elementDurationOverrides,
} from '../src/lib/preferences/durationPrefs'
import {
  setGlyphOverride,
  glyphOverrides,
  setGlyphScale,
  getGlyphScale,
  setGlyphOutlineSelection,
  getGlyphOutlineSelection,
  setGlyphGlow,
  getGlyphGlow,
} from '../src/lib/preferences/glyphPrefs'
import { GLYPH_GLOW_DEFAULT, GLYPH_SIZE_DEFAULT } from '../src/lib/studio/glyphs'
import { glyphPrefOverridesMatchShipped } from '../src/lib/preferences/coachPrefs'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(preferenceIds().length >= 14, 'preference registry populated')
assert(
  PREFERENCE_REGISTRY.some((p) => p.id === 'document.designInputs.speedMps' && p.scope === 'document'),
  'design speed registered as document scope',
)
assert(
  PREFERENCE_REGISTRY.some((p) => p.id === 'studio.dockLayout' && p.section === 'layout'),
  'dock layout registered under layout section',
)

const coachSettingsRegistryIds = [
  'compliance.overlayTemplates',
  'appearance.userThemes',
  'athlete.profile',
] as const
for (const id of coachSettingsRegistryIds) {
  const entry = PREFERENCE_REGISTRY.find((p) => p.id === id)
  assert(entry?.scope === 'coach-local', `${id} registered as coach-local`)
}
const registryIds = new Set(preferenceIds())
assert(registryIds.size === preferenceIds().length, 'preference registry ids are unique')

const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
assert(doc.version === 1, 'coach prefs version')
assert(typeof doc.studio.blockPathTimeOverlap === 'boolean', 'studio fields present')
assert(doc.studio.uiScale === 'default' || doc.studio.uiScale === 'large', 'uiScale preset')
assert(doc.studio.paneLayoutMode === 'floating', 'shipped layout mode is floating')
assert(doc.studio.showElementNumbering === true, 'shipped element numbering on')
assert(doc.studio.minimizeMusicLane === true, 'shipped music lane minimized')
assert(glyphPrefOverridesMatchShipped(doc.glyphs), 'shipped glyph overrides present')
assert(doc.glyphScale === 1, 'shipped glyph scale')
assert(doc.glyphGlow === false, 'shipped glyph glow off')

const mutated = {
  ...doc.studio,
  blockPathTimeOverlap: true,
  showIceCoverageHeatmap: true,
}
writeCoachPrefsStudio(mutated)
assert(!studioSectionAtDefaults(mutated), 'detect non-default studio section')

resetPreferencesSection('studio')
assert(studioSectionAtDefaults(), 'studio section reset')

// Personalization-tab fields (rink line preset, hockey markers, path-authoring toggles) are a
// distinct section from Studio's — changing them must not fool "Reset Studio section" into
// looking dirty for a button that can't touch them, and must have their own working reset.
assert(personalizationSectionAtDefaults(), 'personalization section starts at defaults')
setStudioConfig({ rippleTimelineMoves: true, autoSavePaths: false })
assert(!personalizationSectionAtDefaults(), 'detect non-default personalization section')
assert(studioSectionAtDefaults(), 'studio section unaffected by personalization-tab edits')
resetPreferencesSection('studio')
assert(!personalizationSectionAtDefaults(), "reset studio section doesn't touch personalization fields")
resetPreferencesSection('personalization')
assert(personalizationSectionAtDefaults(), 'personalization section reset')

setStudioConfig({ snapToBeat: true, showBeatGrid: true })
assert(!timelineSectionAtDefaults(), 'detect non-default timeline section')
setElementDurationOverride('3Lz', 1.8)
assert(!timelineSectionAtDefaults(), 'per-element override marks timeline non-default')
resetPreferencesSection('timeline')
assert(timelineSectionAtDefaults(), 'timeline section reset')
assert(Object.keys(get(elementDurationOverrides)).length === 0, 'element overrides cleared on reset')

setGlyphOverride('jump', { symbolColor: 'text' })
assert(!glyphsSectionAtDefaults(), 'glyph override marks glyphs non-default')
resetPreferencesSection('glyphs')
assert(glyphsSectionAtDefaults(), 'glyphs section reset')
assert(glyphPrefOverridesMatchShipped(get(glyphOverrides)), 'glyph overrides match shipped defaults on reset')

setGlyphOverride('spin', { shape: 'star', shapeColor: 'elements' })
assert(get(glyphOverrides).spin?.shape === 'star', 'spin shape override stored')
setGlyphOverride('spin', { shapeColor: 'path' })
assert(get(glyphOverrides).spin?.shape === undefined, 'reverting shape clears stale override key')
assert(get(glyphOverrides).spin?.shapeColor === 'path', 'other override fields kept')

resetPreferencesSection('glyphs')

setGlyphScale(1.5)
assert(getGlyphScale() === 1.5, 'glyph scale stored')
resetPreferencesSection('glyphs')
assert(getGlyphScale() === GLYPH_SIZE_DEFAULT, 'glyph scale reset')

setGlyphOutlineSelection('path')
assert(getGlyphOutlineSelection() === 'path', 'glyph outline selection stored')
setGlyphGlow(false)
assert(getGlyphGlow() === false, 'glyph glow stored')
resetPreferencesSection('glyphs')
assert(getGlyphOutlineSelection() === 'none', 'glyph outline selection reset')
assert(getGlyphGlow() === GLYPH_GLOW_DEFAULT, 'glyph glow reset')

setStudioConfig({
  paneLayoutMode: 'docked',
  floatPanesManual: false,
  dockPanesManual: true,
})
assert(!layoutSectionAtDefaults(), 'detect non-default layout section')
resetPreferencesSection('layout')
assert(layoutSectionAtDefaults(), 'layout section reset')

const sampleProfile: AthleteProfile = {
  athleteId: 'test-athlete',
  label: 'Test',
  discipline: 'women',
  roster: { jumps: [], spins: [], steps: [] },
  planning: {
    glideSpeedPreset: 'custom',
    glideSpeedMps: 6.2,
    defaultSuccessRate: 0.8,
    minStretchIndex: 12,
    minZoneFraction: 0.1,
  },
}
setAthleteProfile(sampleProfile)
assert(!athletePlanningAtDefaults(sampleProfile), 'detect non-default athlete planning')
resetPreferencesSection('athlete')
assert(athletePlanningAtDefaults(get(athleteProfile)), 'athlete planning reset')

console.log('[SUCCESS]: preferences-coach-prefs-test passed')
