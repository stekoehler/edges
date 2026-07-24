/** WP-B — coach preferences bucket + registry. */

import { DEFAULT_STUDIO_CONFIG } from '../src/lib/studio/studioConfig'
import {
  loadCoachPrefsDocument,
  writeCoachPrefsStudio,
} from '../src/lib/preferences/coachPrefs'
import { PREFERENCE_REGISTRY, preferenceIds } from '../src/lib/preferences/registry'
import { resetPreferencesSection, studioSectionAtDefaults } from '../src/lib/preferences/reset'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(preferenceIds().length >= 8, 'preference registry populated')
assert(
  PREFERENCE_REGISTRY.some((p) => p.id === 'document.designInputs.speedMps' && p.scope === 'document'),
  'design speed registered as document scope',
)

const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
assert(doc.version === 1, 'coach prefs version')
assert(typeof doc.studio.blockPathTimeOverlap === 'boolean', 'studio fields present')

const mutated = {
  ...doc.studio,
  blockPathTimeOverlap: true,
  showIceCoverageHeatmap: true,
}
writeCoachPrefsStudio(mutated)
assert(!studioSectionAtDefaults(mutated), 'detect non-default studio section')

resetPreferencesSection('studio')
assert(studioSectionAtDefaults(), 'studio section reset')

console.log('[SUCCESS]: preferences-coach-prefs-test passed')
