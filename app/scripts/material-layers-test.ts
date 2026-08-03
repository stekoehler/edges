/** Per-tier material layer emission + mode scaling. */

import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { strategyFor } from '../src/lib/theme/gradientStrategies'
import { materialPresetById } from '../src/lib/theme/materialPresets'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import {
  classToTier,
  TIER_MODE_PROFILE,
  tierPasses,
} from '../src/lib/theme/materialTiers'
import type { ThemeInput } from '../src/lib/theme/types'

function firstAlpha(stack: string | null): number {
  const m = stack ? /rgba?\([^)]*?([\d.]+)\)/.exec(stack) : null
  return m ? parseFloat(m[1]) : 0
}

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

// The tier/mode sheen-intensity matrix (TIER_MODE_PROFILE) must actually scale the composed
// sheen alpha, not just exist as an unused constant table — scaleSheen() used to be a no-op
// for every peak other than exactly 1, silently discarding this whole matrix.
const ctx = { mode: 'light' as const, accentRgb: '0,0,0' }
const metalStrategy = strategyFor(liquid.material)
const fullPeak = firstAlpha(metalStrategy.deriveSheen(liquid.material, 'paneBody', ctx, 1))
const halfPeak = firstAlpha(metalStrategy.deriveSheen(liquid.material, 'paneBody', ctx, 0.5))
const offPeak = metalStrategy.deriveSheen(liquid.material, 'paneBody', ctx, 0)
assert(fullPeak > 0, 'metal sheen produces a real alpha at full peak')
assert(Math.abs(halfPeak - fullPeak * 0.5) < 0.0005, 'peakScale linearly scales sheen alpha')
assert(offPeak !== null && firstAlpha(offPeak) === 0, 'zero peakScale collapses sheen alpha to zero')

console.log('[SUCCESS]: material-layers-test passed')
