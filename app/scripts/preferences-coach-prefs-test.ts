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

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(preferenceIds().length >= 13, 'preference registry populated')
assert(
  PREFERENCE_REGISTRY.some((p) => p.id === 'document.designInputs.speedMps' && p.scope === 'document'),
  'design speed registered as document scope',
)
assert(
  PREFERENCE_REGISTRY.some((p) => p.id === 'studio.dockLayout' && p.section === 'layout'),
  'dock layout registered under layout section',
)

const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
assert(doc.version === 1, 'coach prefs version')
assert(typeof doc.studio.blockPathTimeOverlap === 'boolean', 'studio fields present')
assert(doc.durations.element === CANONICAL_DURATION_DEFAULTS.element, 'duration defaults present')

const mutated = {
  ...doc.studio,
  blockPathTimeOverlap: true,
  showIceCoverageHeatmap: true,
}
writeCoachPrefsStudio(mutated)
assert(!studioSectionAtDefaults(mutated), 'detect non-default studio section')

resetPreferencesSection('studio')
assert(studioSectionAtDefaults(), 'studio section reset')

setStudioConfig({ snapToBeat: true, showBeatGrid: true })
assert(!timelineSectionAtDefaults(), 'detect non-default timeline section')
setElementDurationOverride('3Lz', 1.8)
assert(!timelineSectionAtDefaults(), 'per-element override marks timeline non-default')
resetPreferencesSection('timeline')
assert(timelineSectionAtDefaults(), 'timeline section reset')
assert(Object.keys(get(elementDurationOverrides)).length === 0, 'element overrides cleared on reset')

setStudioConfig({
  paneLayoutMode: 'floating',
  floatPanesManual: true,
  dockPanesManual: false,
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
