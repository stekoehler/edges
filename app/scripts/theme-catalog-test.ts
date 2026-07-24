/** Theme catalog tier + mode filtering — coach vs WIP vs archived. */

import {
  coachThemePresets,
  devArchivedPresets,
  devWipPresets,
  presetSupportsMode,
} from '../src/lib/theme/themeCatalog'
import { LEGACY_PRESET_REDIRECT, THEME_PRESETS, themePresetById } from '../src/lib/theme/themePresets'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(coachThemePresets('light').length === 8, '8 light coach themes')
assert(coachThemePresets('dark').length === 8, '8 dark coach themes')

const lightIds = coachThemePresets('light').map((p) => p.id)
const darkIds = coachThemePresets('dark').map((p) => p.id)

assert(lightIds.includes('lavender'), 'lavender in light pool')
assert(!darkIds.includes('lavender'), 'lavender not in dark pool')
assert(lightIds.includes('lumeslate'), 'lumeslate in light pool')
assert(!darkIds.includes('lumeslate'), 'lumeslate not in dark pool')
assert(!lightIds.includes('nocturne'), 'nocturne not in light pool')
assert(darkIds.includes('nocturne'), 'nocturne in dark pool')
assert(darkIds.includes('quicksilver'), 'quicksilver in dark pool')
assert(!lightIds.includes('quicksilver'), 'quicksilver not in light pool')
assert(lightIds.includes('glass'), 'glass in light pool')
assert(darkIds.includes('smoked-glass'), 'smoked glass in dark pool')
assert(!lightIds.includes('smoked-glass'), 'smoked glass not in light pool')
assert(!darkIds.includes('glass'), 'glass not in dark pool')
assert(lightIds[0] === 'ice', 'ice first in light pool')

for (const preset of coachThemePresets('light')) {
  assert(preset.tier === 'shipping', `${preset.id} coach tier shipping`)
  assert(presetSupportsMode(preset, 'light'), `${preset.id} supports light`)
}

for (const preset of coachThemePresets('dark')) {
  assert(preset.tier === 'shipping', `${preset.id} coach tier shipping`)
  assert(presetSupportsMode(preset, 'dark'), `${preset.id} supports dark`)
}

const wipIds = devWipPresets('light').map((p) => p.id)
assert(!wipIds.includes('glass'), 'glass not wip')
assert(!wipIds.includes('smoked-glass'), 'smoked glass not wip')
assert(wipIds.includes('aurora'), 'aurora wip')
assert(wipIds.includes('tangerine'), 'tangerine wip')

const lavender = themePresetById('lavender')
assert(lavender != null, 'lavender preset exists')
assert(lavender!.id === 'lavender', 'lavender id')
assert(!lavender!.darkAnchors, 'lavender has no dark anchors')

const emberResolved = themePresetById('ember')
assert(emberResolved?.id === 'lavender', 'ember legacy resolves to lavender')
const glassPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'glass')!
const smokedPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!
assert(glassPreset.modes.length === 1 && glassPreset.modes[0] === 'light', 'glass light-only')
assert(smokedPreset.modes.length === 1 && smokedPreset.modes[0] === 'dark', 'smoked glass dark-only')
assert(themePresetById('smoked-glass')?.id === 'smoked-glass', 'smoked-glass preset id')
assert(LEGACY_PRESET_REDIRECT.ember?.id === 'lavender', 'ember redirect registered')

const archived = THEME_PRESETS.filter((p) => p.tier === 'archived')
assert(!archived.some((p) => p.id === 'quicksilver'), 'quicksilver is shipping not archived')
assert(coachThemePresets('dark').some((p) => p.id === 'quicksilver'), 'quicksilver in coach dark')

const archivedDark = devArchivedPresets('dark').map((p) => p.id)
assert(!archivedDark.includes('quicksilver'), 'quicksilver not in dev archived')

console.log('[SUCCESS]: theme-catalog-test passed')
