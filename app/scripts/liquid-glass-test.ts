/** Liquid glass gradient strategy — rim, specular, inset bevel tokens. */

import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { materialForPreset } from '../src/lib/theme/themePresets'
import type { ThemeInput } from '../src/lib/theme/types'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput
const smoked = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!

const light = buildTheme({
  ...input,
  anchors: smoked.anchors,
  material: materialForPreset(smoked, 'light'),
  chromaDerive: { iceDepth: 1 },
  mode: 'light',
})

assert(light.cssVars[tierToken('paneBody', 'rim')] !== 'none', 'liquid glass pane body rim')
assert(light.cssVars[tierToken('paneBody', 'specular')] !== 'none', 'liquid glass pane body specular')
assert(light.cssVars[tierToken('paneHeader', 'rim')] !== 'none', 'liquid glass header rim')
assert(light.cssVars['--material-pane-inset-highlight'] !== 'none', 'liquid glass inset highlight')

const dark = buildTheme({
  ...input,
  anchors: smoked.darkAnchors!,
  material: materialForPreset(smoked, 'dark'),
  chromaDerive: { iceDepth: 0.35 },
  mode: 'dark',
})

assert(dark.cssVars['--glass-blur'] === '28px', 'liquid glass dark vibrancy blur')
assert(dark.cssVars[tierToken('paneHeader', 'specular')] !== 'none', 'liquid glass dark header specular')
assert(dark.cssVars['--material-pane-backdrop'] !== 'none', 'liquid glass keeps backdrop frost')

console.log('[SUCCESS]: liquid-glass-test passed')
