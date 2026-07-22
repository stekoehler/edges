/** Per-tier material layer emission + mode scaling. */

import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { materialPresetById } from '../src/lib/theme/materialPresets'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import {
  classToTier,
  TIER_MODE_PROFILE,
  tierPasses,
} from '../src/lib/theme/materialTiers'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(classToTier('chrome') === 'chrome', 'classToTier chrome')
assert(classToTier('pane') === 'paneBody', 'classToTier pane')
assert(tierPasses('chrome').includes('grain'), 'chrome has grain pass')

const mult = TIER_MODE_PROFILE.dark.chrome.specularPeak
assert(mult > TIER_MODE_PROFILE.light.chrome.specularPeak, 'dark chrome specular boost')

const input = defaultInput as ThemeInput
const liquid = materialPresetById('liquidMetal')!
const lightOut = buildTheme({
  ...input,
  material: liquid.material,
  chromaDerive: { iceDepth: 0.8 },
  mode: 'light',
})
const darkOut = buildTheme({
  ...input,
  material: liquid.material,
  chromaDerive: { iceDepth: 0.8 },
  mode: 'dark',
})

assert(lightOut.cssVars[tierToken('chrome', 'sheen')] !== 'none', 'liquid metal chrome sheen')
assert(lightOut.cssVars[tierToken('chrome', 'specular')] !== 'none', 'liquid metal chrome specular')
assert(
  lightOut.cssVars[tierToken('paneHeader', 'sheen')] !== lightOut.cssVars[tierToken('paneBody', 'sheen')] ||
    lightOut.cssVars[tierToken('paneHeader', 'specular')] !== 'none',
  'header vs body tier differentiation',
)

const defaultOut = buildTheme({ ...input, mode: 'light' })
assert(defaultOut.cssVars[tierToken('chrome', 'sheen')] === 'none', 'default chrome sheen off')

console.log('[SUCCESS]: material-layers-test passed')
