/** Liquid glass gradient strategy — rim, specular, inset bevel tokens. */

import { createHash } from 'node:crypto'
import defaultInput from '../src/lib/theme/anchors.default.json'
import { buildTheme } from '../src/lib/theme/buildTheme'
import { tierToken } from '../src/lib/theme/materialTokenSchema'
import { SHOWCASE_THEME_PRESETS } from '../src/lib/theme/showcasePresets'
import { materialForPreset } from '../src/lib/theme/themePresets'
import type { ThemeInput } from '../src/lib/theme/types'

/** Recompute after bundle/pipeline changes: vite-node scripts/_glass-hash.ts pattern in liquid-glass-test.
 *  Bumped 2026-08-03: scaleSheen() was a no-op for every peak != 1 (materialPipeline.ts), so the
 *  tier/mode sheen-intensity matrix never actually applied — fixed by threading peakScale through
 *  GradientStrategy.deriveSheen/deriveAccentSheen (mirroring deriveSpecular/deriveRim), which
 *  legitimately changes these bundles' sheen tokens. */
const GLASS_LIGHT_LOCK = '22daa28b0d93df700964e9d734eee2fed16457637c6740572a7baa382adb7e35'
const SMOKED_GLASS_DARK_LOCK = '108efa90516a10c2eaebe2f386869d75a6be44a680ca6f065e26d58c8993d450'

function lockHash(
  anchors: (typeof SHOWCASE_THEME_PRESETS)[0]['anchors'],
  material: ReturnType<typeof materialForPreset>,
  mode: 'light' | 'dark',
  chromaDerive: { iceDepth: number; rinkGlowStrength: number },
): string {
  const out = buildTheme({ ...defaultInput, anchors, material, chromaDerive, mode })
  const keys = Object.keys(out.cssVars)
    .filter(
      (k) =>
        k.startsWith('--material-') ||
        k.startsWith('--glass-') ||
        k === '--shadow-ink-pane' ||
        k === '--shadow-ink-pane-lift',
    )
    .sort()
  const payload = keys.map((k) => `${k}=${out.cssVars[k]}`).join('\n')
  return createHash('sha256').update(payload).digest('hex')
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const input = defaultInput as ThemeInput
const glassPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'glass')!
const smokedPreset = SHOWCASE_THEME_PRESETS.find((p) => p.id === 'smoked-glass')!

const light = buildTheme({
  ...input,
  anchors: glassPreset.anchors,
  material: materialForPreset(glassPreset, 'light'),
  chromaDerive: { iceDepth: 1, rinkGlowStrength: 0 },
  mode: 'light',
})

assert(light.cssVars['--glass-blur'] === '4px', 'glass light vibrancy blur')
assert(
  light.cssVars['--material-pane-bg'] === 'var(--surface-glass-faint)',
  'glass light pane border strategy frost fill',
)
assert(light.cssVars['--material-pane-backdrop'].includes('brightness(1.04)'), 'glass light backdrop lift')
assert(light.cssVars['--material-pane-lens-wash'].includes('225,236,252'), 'glass light cool lens wash')
assert(light.cssVars['--material-pane-lens-blend'] === 'normal', 'glass light lens blend')
assert(light.cssVars['--material-pane-prism-ring'].includes('conic-gradient'), 'glass light prismatic ring')
assert(light.cssVars['--material-pane-bevel-shade'].includes('linear-gradient'), 'glass light bevel shade')
assert(light.cssVars['--shadow-ink-pane'].includes('0 0 0 1px'), 'glass light glow elevation border')
assert(!light.cssVars['--shadow-ink-pane'].includes(', 0 0'), 'glass light no pane glow halo')
assert(!light.cssVars['--shadow-ink-pane'].includes('-12px'), 'glass light no drop shadow')

assert(light.cssVars[tierToken('paneBody', 'rim')] === 'none', 'liquid glass pane lens defers body rim')
assert(light.cssVars[tierToken('paneBody', 'specular')] === 'none', 'liquid glass pane lens defers body specular')
assert(light.cssVars[tierToken('paneBody', 'sheen')] === 'none', 'liquid glass pane lens defers body sheen')
assert(light.cssVars['--material-pane-lens-wash'] !== 'none', 'liquid glass unified pane wash')
assert(light.cssVars['--material-pane-lens-curve'] !== 'none', 'liquid glass pane crown curve')
assert(light.cssVars['--material-pane-exterior-rim'] !== 'none', 'liquid glass exterior rim')
assert(light.cssVars['--material-pane-exterior-rim'].includes('176,210,255'), 'glass light spectral rim')
assert(
  light.cssVars['--material-pane-border'] === 'var(--material-list-border)',
  'glass light pane border strategy list stroke',
)
assert(light.cssVars['--material-data-plane-bg'] !== 'transparent', 'liquid glass timeline data plane fill')

const dark = buildTheme({
  ...input,
  anchors: smokedPreset.darkAnchors!,
  material: materialForPreset(smokedPreset, 'dark'),
  chromaDerive: { iceDepth: 0.35, rinkGlowStrength: 0 },
  mode: 'dark',
})

assert(dark.cssVars['--glass-blur'] === '20px', 'smoked glass dark vibrancy blur')
assert(dark.cssVars['--material-pane-exterior-rim'] !== 'none', 'smoked glass dark exterior rim')
assert(!dark.cssVars['--material-pane-exterior-rim'].includes('0 0 28px'), 'smoked glass no default outer halo')
assert(!dark.cssVars['--shadow-ink-pane'].includes(', 0 0'), 'smoked glass dark no elevation halo')
assert(parseFloat(dark.cssVars['--material-pane-bg'].split(',')[3]) < 0.08, 'smoked glass dark lens body alpha')
assert(dark.cssVars[tierToken('paneHeader', 'specular')] === 'none', 'smoked glass dark header specular')
assert(dark.cssVars['--material-pane-backdrop'] !== 'none', 'smoked glass keeps backdrop frost')
assert(dark.cssVars['--material-pane-backdrop-docked'] !== 'none', 'smoked glass docked backdrop')
assert(dark.cssVars['--material-pane-exterior-rim-docked'] !== 'none', 'smoked glass docked hairline')
assert(dark.cssVars['--material-pane-header-backdrop'] === 'none', 'smoked glass unified pane frost')
assert(dark.cssVars['--material-pane-header-bg'] === 'transparent', 'smoked glass transparent header fill')
assert(dark.cssVars['--material-pane-lens-wash'] !== 'none', 'smoked glass pane lens wash')
assert(dark.cssVars['--material-pane-prism-ring'] === 'none', 'smoked glass no light prism ring')
assert(dark.cssVars['--material-pane-bevel-shade'] === 'none', 'smoked glass no light bevel shade')
assert(dark.cssVars[tierToken('paneHeader', 'specular')] === 'none', 'smoked glass no header specular cut')
assert(dark.cssVars[tierToken('paneHeader', 'rim')] === 'none', 'smoked glass no header rim cut')
assert(dark.cssVars['--material-pane-edge-curve'] !== 'none', 'smoked glass pane edge curve')
assert(dark.cssVars['--material-chrome-inset-divider'] === 'transparent', 'smoked glass quiet intra-pane dividers')
assert(dark.cssVars['--material-data-plane-bg'] !== 'transparent', 'smoked glass dark data plane fill')
assert(dark.cssVars['--rink-surface-filter'] === 'none', 'smoked glass rink glow off')

assert(dark.cssVars['--material-pane-header-backdrop-docked'] === 'none', 'docked header skips double blur')

assert(
  lockHash(glassPreset.anchors, materialForPreset(glassPreset, 'light'), 'light', {
    iceDepth: 1,
    rinkGlowStrength: 0,
  }) === GLASS_LIGHT_LOCK,
  'glass light bundle lock hash',
)
assert(
  lockHash(smokedPreset.darkAnchors!, materialForPreset(smokedPreset, 'dark'), 'dark', {
    iceDepth: 0.35,
    rinkGlowStrength: 0,
  }) === SMOKED_GLASS_DARK_LOCK,
  'smoked glass dark bundle lock hash',
)

console.log('[SUCCESS]: liquid-glass-test passed')
