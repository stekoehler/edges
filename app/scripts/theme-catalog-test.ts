/** Theme catalog tier + mode filtering — coach vs WIP vs archived. */

import {
  coachThemePresets,
  devArchivedPresets,
  devWipPresets,
  presetSupportsMode,
} from '../src/lib/theme/themeCatalog'
import { LEGACY_PRESET_REDIRECT, THEME_PRESETS, themePresetById } from '../src/lib/theme/themePresets'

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
assert(lightIds.includes('smoked-glass'), 'smoked-glass in light pool')
assert(darkIds.includes('smoked-glass'), 'smoked-glass in dark pool')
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
assert(!wipIds.includes('smoked-glass'), 'smoked-glass not wip')
assert(wipIds.includes('aurora'), 'aurora wip')
assert(wipIds.includes('tangerine'), 'tangerine wip')

const lavender = themePresetById('lavender')
assert(lavender != null, 'lavender preset exists')
assert(lavender!.id === 'lavender', 'lavender id')
assert(!lavender!.darkAnchors, 'lavender has no dark anchors')

const emberResolved = themePresetById('ember')
assert(emberResolved?.id === 'lavender', 'ember legacy resolves to lavender')
assert(LEGACY_PRESET_REDIRECT.ember?.id === 'lavender', 'ember redirect registered')

const archived = THEME_PRESETS.filter((p) => p.tier === 'archived')
assert(!archived.some((p) => p.id === 'quicksilver'), 'quicksilver is shipping not archived')
assert(coachThemePresets('dark').some((p) => p.id === 'quicksilver'), 'quicksilver in coach dark')

const archivedDark = devArchivedPresets('dark').map((p) => p.id)
assert(!archivedDark.includes('quicksilver'), 'quicksilver not in dev archived')

console.log('[SUCCESS]: theme-catalog-test passed')
