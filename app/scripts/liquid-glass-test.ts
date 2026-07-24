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

assert(light.cssVars[tierToken('paneBody', 'rim')] === 'none', 'liquid glass pane lens defers body rim')
assert(light.cssVars[tierToken('paneBody', 'specular')] === 'none', 'liquid glass pane lens defers body specular')
assert(light.cssVars[tierToken('paneBody', 'sheen')] === 'none', 'liquid glass pane lens defers body sheen')
assert(light.cssVars['--material-pane-lens-wash'] !== 'none', 'liquid glass unified pane wash')
assert(light.cssVars['--material-pane-lens-curve'] !== 'none', 'liquid glass pane crown curve')
assert(light.cssVars['--material-pane-exterior-rim'] !== 'none', 'liquid glass exterior rim')
assert(light.cssVars['--material-pane-border'] === 'transparent', 'liquid glass drops stroke border')
assert(light.cssVars['--material-data-plane-bg'] !== 'transparent', 'liquid glass timeline data plane fill')

const dark = buildTheme({
  ...input,
  anchors: smoked.darkAnchors!,
  material: materialForPreset(smoked, 'dark'),
  chromaDerive: { iceDepth: 0.35, rinkGlowStrength: 0 },
  mode: 'dark',
})

assert(dark.cssVars['--glass-blur'] === '40px', 'liquid glass dark vibrancy blur')
assert(dark.cssVars['--material-pane-exterior-rim'] !== 'none', 'liquid glass dark exterior rim')
assert(!dark.cssVars['--material-pane-exterior-rim'].includes('0 0 28px'), 'liquid glass no default outer halo')
assert(!dark.cssVars['--shadow-ink-pane'].includes(', 0 0'), 'smoked glass dark no elevation halo')
assert(parseFloat(dark.cssVars['--material-pane-bg'].split(',')[3]) < 0.08, 'liquid glass dark lens body alpha')
assert(dark.cssVars[tierToken('paneHeader', 'specular')] === 'none', 'liquid glass dark header specular')
assert(dark.cssVars['--material-pane-backdrop'] !== 'none', 'liquid glass keeps backdrop frost')
assert(dark.cssVars['--material-pane-backdrop-docked'] !== 'none', 'liquid glass docked backdrop')
assert(dark.cssVars['--material-pane-exterior-rim-docked'] !== 'none', 'liquid glass docked hairline')
assert(dark.cssVars['--material-pane-header-backdrop'] === 'none', 'liquid glass unified pane frost')
assert(dark.cssVars['--material-pane-header-bg'] === 'transparent', 'liquid glass transparent header fill')
assert(dark.cssVars['--material-pane-lens-wash'] !== 'none', 'liquid glass pane lens wash')
assert(dark.cssVars[tierToken('paneHeader', 'specular')] === 'none', 'liquid glass no header specular cut')
assert(dark.cssVars[tierToken('paneHeader', 'rim')] === 'none', 'liquid glass no header rim cut')
assert(dark.cssVars['--material-pane-edge-curve'] !== 'none', 'liquid glass pane edge curve')
assert(dark.cssVars['--material-chrome-inset-divider'] === 'transparent', 'liquid glass quiet intra-pane dividers')
assert(dark.cssVars['--material-data-plane-bg'] !== 'transparent', 'liquid glass dark data plane fill')
assert(dark.cssVars['--rink-surface-filter'] === 'none', 'smoked glass rink glow off')

assert(dark.cssVars['--material-pane-header-backdrop-docked'] === 'none', 'docked header skips double blur')

console.log('[SUCCESS]: liquid-glass-test passed')
