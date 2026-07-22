/** Showcase appearance bundles — chroma + material land together. */

import { get } from 'svelte/store'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import { materialForPreset } from '../src/lib/theme/themePresets'
import type { ThemeInput } from '../src/lib/theme/types'
import {
  applyMaterialPreset,
  applyThemePreset,
  resetStudioThemePrefs,
  studioTheme,
} from '../src/lib/studio/studioTheme'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput

assert(SHOWCASE_THEME_PRESETS.length >= 5, 'showcase preset count')

for (const preset of SHOWCASE_THEME_PRESETS) {
  assert(preset.materialBundle != null, `${preset.id} has material bundle`)
  assert(preset.materialId != null, `${preset.id} has materialId`)
  const material = materialForPreset(preset, 'light')
  const output = buildTheme({
    ...input,
    anchors: preset.anchors,
    material,
    chromaDerive: preset.chromaDerive ?? { iceDepth: 0 },
    mode: 'light',
  })
  assert(
    output.cssVars[tierToken('chrome', 'sheen')] !== 'none' ||
      output.cssVars['--material-pane-gradient'] !== 'none',
    `${preset.id} emits chrome or legacy pane sheen`,
  )
  if (material.gradient.kind === 'iridescent') {
    assert(
      output.cssVars[tierToken('accent', 'sheen')] !== 'none',
      `${preset.id} emits accent tier sheen`,
    )
  }
  assert(
    output.cssVars[tierToken('paneHeader', 'sheen')] !== output.cssVars[tierToken('paneBody', 'sheen')] ||
      output.cssVars[tierToken('paneHeader', 'specular')] !== 'none',
    `${preset.id} header vs body tier differ`,
  )
}

resetStudioThemePrefs()
applyMaterialPreset('iridescent')
assert(get(studioTheme).prefs.material.gradient.kind === 'iridescent', 'iridescent applied')

applyThemePreset('frost')
assert(get(studioTheme).prefs.material.gradient.kind === 'none', 'chroma-only preset resets material')
assert(get(studioTheme).prefs.materialId === 'default', 'chroma-only preset resets materialId')

applyThemePreset('prism')
assert(get(studioTheme).prefs.presetId === 'prism', 'prism presetId')
assert(get(studioTheme).prefs.material.gradient.kind === 'iridescent', 'prism iridescent material')
assert(get(studioTheme).prefs.material.pointer.axis === 'position', 'prism position glint')
assert(get(studioTheme).prefs.material.pointer.influence > 0, 'prism pointer influence')
assert(get(studioTheme).prefs.anchors.chrome === '#6e5ce6', 'prism violet chrome')

const prismLight = buildTheme({
  ...input,
  anchors: SHOWCASE_THEME_PRESETS.find((p) => p.id === 'prism')!.anchors,
  material: materialForPreset(SHOWCASE_THEME_PRESETS.find((p) => p.id === 'prism')!, 'light'),
  chromaDerive: { iceDepth: 0.5 },
  mode: 'light',
})
assert(
  prismLight.cssVars[tierToken('chrome', 'sheen')]!.includes('hsla'),
  'prism light chrome spectral sheen',
)
assert(
  prismLight.cssVars[tierToken('paneBody', 'sheen')]!.includes('hsla'),
  'prism light pane body spectral sheen',
)

applyThemePreset('quicksilver')
assert(get(studioTheme).prefs.material.gradient.kind === 'metalSweep', 'quicksilver metal')
assert(get(studioTheme).prefs.material.pointer.influence > 0, 'quicksilver header glint tracking')
assert(get(studioTheme).prefs.material.pointer.axis === 'position', 'quicksilver position axis')
assert(get(studioTheme).prefs.material.blur === 1, 'quicksilver 1px frost blur')
assert(get(studioTheme).prefs.material.paneBg === 0.05, 'quicksilver pane fill')
assert(get(studioTheme).prefs.material.specular.hardness < 0.75, 'quicksilver soft specular')

const prismDark = buildTheme({
  ...input,
  anchors: SHOWCASE_THEME_PRESETS.find((p) => p.id === 'prism')!.darkAnchors!,
  material: materialForPreset(SHOWCASE_THEME_PRESETS.find((p) => p.id === 'prism')!, 'dark'),
  chromaDerive: { iceDepth: 0.5 },
  mode: 'dark',
})
const prismChrome = prismDark.cssVars[tierToken('chrome', 'sheen')]
assert(prismChrome.includes('hsla'), 'prism dark chrome spectral sheen')
assert(
  prismDark.cssVars['--material-chrome-sheen-blend'] === 'screen',
  'prism dark chrome screen blend',
)

const qsPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'quicksilver')!
const qsDark = buildTheme({
  ...input,
  anchors: qsPreset.darkAnchors!,
  material: materialForPreset(qsPreset, 'dark'),
  chromaDerive: { iceDepth: 0.35 },
  mode: 'dark',
})
assert(
  qsDark.cssVars[tierToken('paneBody', 'sheen')]!.includes('radial-gradient'),
  'quicksilver pane body liquid radial sheen',
)
assert(
  qsDark.cssVars['--material-header-glint-alpha'] !== '0',
  'quicksilver header glint alpha on',
)
assert(qsDark.cssVars['--glass-blur'] === '1px', 'quicksilver 1px blur token')
assert(
  qsDark.cssVars[tierToken('paneBody', 'specular')] !== 'none',
  'quicksilver pane body specular',
)
assert(
  qsDark.cssVars['--material-paneHeader-sheen-blend'] === 'soft-light',
  'quicksilver header soft-light sheen',
)

console.log('[SUCCESS]: showcase-presets-test passed')
