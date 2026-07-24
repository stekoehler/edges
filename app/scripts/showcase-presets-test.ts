/** Showcase appearance bundles — chroma + material land together. */

import { get } from 'svelte/store'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import { materialForPreset, chromaDeriveForPreset, systemForPreset } from '../src/lib/theme/themePresets'
import type { ThemeInput } from '../src/lib/theme/types'
import {
  applyMaterialPreset,
  applyThemePreset,
  resetStudioThemePrefs,
  setStudioThemeMode,
  setStudioThemePrefs,
  studioTheme,
} from '../src/lib/studio/studioTheme'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput

assert(SHOWCASE_THEME_PRESETS.length >= 6, 'showcase preset count')

for (const preset of SHOWCASE_THEME_PRESETS) {
  assert(preset.materialBundle != null, `${preset.id} has material bundle`)
  const material = materialForPreset(preset, 'light')
  const output = buildTheme({
    ...input,
    anchors: preset.anchors,
    material,
    chromaDerive: preset.chromaDerive ?? { iceDepth: 0 },
    mode: 'light',
  })
  const hasSheen =
    output.cssVars[tierToken('chrome', 'sheen')] !== 'none' ||
    output.cssVars['--material-pane-gradient'] !== 'none'
  const isGlassFirst =
    (material.gradient.kind === 'none' || material.gradient.kind === 'liquidGlass') &&
    (material.blur >= 4 || material.paneBg >= 0.1 || material.paneHeader >= 0.1)
  assert(hasSheen || isGlassFirst, `${preset.id} emits sheen or glass-first material`)
  if (material.gradient.kind === 'iridescent') {
    assert(
      output.cssVars[tierToken('accent', 'sheen')] !== 'none',
      `${preset.id} emits accent tier sheen`,
    )
  }
  const isLiquidGlass = material.gradient.kind === 'liquidGlass'
  assert(
    isLiquidGlass
      ? output.cssVars['--material-pane-lens-wash'] !== 'none'
      : output.cssVars[tierToken('paneHeader', 'sheen')] !== output.cssVars[tierToken('paneBody', 'sheen')] ||
          output.cssVars[tierToken('paneHeader', 'specular')] !== 'none' ||
          output.cssVars[tierToken('paneHeader', 'rim')] !== 'none',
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
  prismLight.cssVars[tierToken('paneBody', 'sheen')]!.includes('hsla'),
  'prism light pane body spectral sheen',
)
assert(
  prismLight.cssVars[tierToken('chrome', 'sheen')] === 'none',
  'prism light chrome sheen deferred to pointer runtime',
)

const qsPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'quicksilver')!
applyThemePreset('quicksilver')
assert(get(studioTheme).prefs.mode === 'dark', 'quicksilver forces dark on coach apply')
assert(get(studioTheme).prefs.presetId === 'quicksilver', 'quicksilver presetId')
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
assert(prismChrome === 'none', 'prism dark chrome sheen deferred to pointer runtime')
assert(
  prismDark.cssVars['--material-chrome-sheen-blend'] === 'screen',
  'prism dark chrome screen blend',
)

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
  qsDark.cssVars[tierToken('paneHeader', 'specular')] === 'none',
  'quicksilver header specular off (pointer sweep owns header)',
)
assert(
  qsDark.cssVars[tierToken('paneHeader', 'sheen')] === 'none',
  'quicksilver header sheen off',
)
assert(
  qsDark.cssVars[tierToken('chrome', 'specular')] === 'none',
  'quicksilver chrome specular off',
)
assert(
  qsDark.cssVars['--material-paneHeader-sheen-blend'] === 'soft-light',
  'quicksilver header soft-light sheen',
)

setStudioThemeMode('light')
applyThemePreset('smoked-glass')
assert(get(studioTheme).prefs.presetId === 'smoked-glass', 'smoked glass presetId')
assert(get(studioTheme).prefs.material.gradient.kind === 'liquidGlass', 'smoked glass liquid glass strategy')
assert(get(studioTheme).prefs.material.blur === 18, 'smoked glass light blur')
assert(get(studioTheme).prefs.material.paneBg < 0.04, 'smoked glass light lens body')
assert(get(studioTheme).prefs.material.paneHeader > get(studioTheme).prefs.material.paneBg, 'smoked glass header/body split')
assert(get(studioTheme).prefs.material.saturation > 1, 'smoked glass light saturation lift')
assert(get(studioTheme).prefs.chromaDerive.iceDepth === 1, 'smoked glass ice depth 1')
assert(get(studioTheme).prefs.chromaDerive.rinkGlowStrength === 0, 'smoked glass rink glow off')
assert(get(studioTheme).prefs.anchors.chrome === '#636366', 'smoked glass neutral chrome')

const smokeLight = buildTheme({
  ...input,
  anchors: SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!.anchors,
  material: materialForPreset(SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!, 'light'),
  chromaDerive: { iceDepth: 1 },
  mode: 'light',
})
assert(smokeLight.cssVars['--glass-blur'] === '18px', 'smoked glass blur token')
assert(smokeLight.cssVars['--glass-saturation'] === '1.28', 'smoked glass saturation token')
assert(smokeLight.cssVars['--material-pane-lens-wash'] !== 'none', 'smoked glass unified pane lens')
assert(
  smokeLight.cssVars['--material-pane-exterior-rim'] !== 'none',
  'smoked glass exterior rim token',
)
assert(smokeLight.cssVars['--material-pane-border'] === 'transparent', 'smoked glass no stroke border')

setStudioThemePrefs({ mode: 'dark' })
applyThemePreset('smoked-glass')
const smokeDarkMat = get(studioTheme).prefs.material
assert(get(studioTheme).prefs.presetId === 'smoked-glass', 'smoked glass dark presetId retained')
assert(smokeDarkMat.blur === 40, 'smoked glass dark liquid blur')
assert(smokeDarkMat.paneBg < 0.07, 'smoked glass dark lens body')
assert(smokeDarkMat.paneHeader >= smokeDarkMat.paneBg, 'smoked glass dark header/body split')
assert(smokeDarkMat.border === 0, 'smoked glass dark rim-only edge')
assert(get(studioTheme).prefs.materialId === null, 'smoked glass clears material preset chip')
assert(get(studioTheme).prefs.chromaDerive.iceDepth === 0.35, 'smoked glass dark ice depth')
assert(get(studioTheme).prefs.chromaDerive.rinkGlowStrength === 0, 'smoked glass dark rink glow off')

const smokeDark = buildTheme({
  ...input,
  anchors: SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!.darkAnchors!,
  material: materialForPreset(SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!, 'dark'),
  chromaDerive: { iceDepth: 0.35 },
  mode: 'dark',
})
assert(smokeDark.cssVars['--glass-blur'] === '40px', 'smoked glass dark blur token')
assert(smokeDark.cssVars['--material-pane-border'] === 'transparent', 'smoked glass dark no stroke')
assert(smokeDark.cssVars[tierToken('paneHeader', 'rim')] === 'none', 'smoked glass dark no header rim cut')
assert(smokeDark.cssVars['--material-pane-lens-wash'] !== 'none', 'smoked glass unified pane lens')

console.log('[SUCCESS]: showcase-presets-test passed')
