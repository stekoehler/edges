/** Runtime studio theme prefs — merge, build, hex normalize. */

import { get } from 'svelte/store'
import {
  DEFAULT_THEME_INPUT,
  defaultChromaDeriveForPreset,
  defaultDeriveForPreset,
  loadStudioThemePrefs,
  normalizeHexInput,
  applyThemePreset,
  resetStudioThemePrefs,
  setStudioThemeMode,
  setStudioThemePrefs,
  studioTheme,
  studioThemeIsCustom,
} from '../src/lib/studio/studioTheme'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(normalizeHexInput('cc584a') === '#cc584a', 'hex normalize adds hash')
assert(normalizeHexInput('#CC584A') === '#cc584a', 'hex normalize lowercases')
assert(normalizeHexInput('not-a-color') === null, 'invalid hex rejected')

const defaults = loadStudioThemePrefs()
assert(defaults.anchors.path === DEFAULT_THEME_INPUT.anchors.path, 'default path anchor')
assert(defaults.material.pane.kind === 'solid', 'default pane border is solid')
assert(defaults.chromaDerive.iceDepth === 0.8, 'default ice chromaDerive iceDepth')
assert(!studioThemeIsCustom(), 'fresh prefs not custom')

setStudioThemePrefs({ anchors: { path: '#00c8b8' } })
const themed = get(studioTheme)
assert(themed.output.accents.teal === '#00c8b8', 'path picker updates teal accent output')
assert(themed.output.cssVars['--glass-blur'] === '8px', 'default blur css var')
assert(themed.output.cssVars['--accent'] === '#007aff', 'default chrome is Apple system blue')
assert(studioThemeIsCustom(), 'patched path marks custom')

setStudioThemePrefs({ system: { warn: '#c45a00' } })
assert(get(studioTheme).output.cssVars['--warn'] === '#c45a00', 'warn picker drives warn')
assert(
  get(studioTheme).output.cssVars['--fail'] === DEFAULT_THEME_INPUT.status.error,
  'warn picker does not recolor destructive error',
)
setStudioThemePrefs({ system: { error: '#d12a3a' } })
assert(get(studioTheme).output.cssVars['--fail'] === '#d12a3a', 'error picker drives fail')
assert(
  get(studioTheme).output.cssVars['--status-error'] === '#d12a3a',
  'error picker drives status-error',
)
assert(get(studioTheme).output.cssVars['--success'] === get(studioTheme).output.cssVars['--status-success-text'], 'success alias linked to good')

setStudioThemePrefs({ anchors: { chrome: '#d000fa' } })
assert(get(studioTheme).prefs.anchors.chrome === '#d000fa', 'chrome picker stores purple')
assert(get(studioTheme).output.cssVars['--accent'] === '#d000fa', 'chrome picker drives --accent')

setStudioThemePrefs({ anchors: { tint: '#d000fa' } })
assert(get(studioTheme).prefs.anchors.tint === '#d000fa', 'tint picker stores purple')

applyThemePreset('frost')
assert(get(studioTheme).prefs.anchors.chrome === '#5f8fbf', 'frost preset applies chrome')
assert(get(studioTheme).prefs.anchors.elements === '#3a7fc4', 'frost preset applies elements')

applyThemePreset('tangerine', { allowWip: true })
assert(get(studioTheme).prefs.anchors.tint === '#ff6600', 'tangerine warm UI tint')
assert(get(studioTheme).prefs.anchors.elements === '#1a6578', 'tangerine cool elements')
assert(get(studioTheme).prefs.anchors.path === '#0a8f8a', 'tangerine teal blade path')

applyThemePreset('catppuccin')
assert(get(studioTheme).prefs.anchors.chrome === '#8839ef', 'catppuccin mauve chrome')
assert(get(studioTheme).prefs.material.pane.kind === 'glass', 'catppuccin latte pane border glass')
setStudioThemeMode('dark')
assert(get(studioTheme).prefs.anchors.surface === '#1e1e2e', 'catppuccin mocha dark')
assert(get(studioTheme).prefs.material.pane.kind === 'glass', 'catppuccin mocha pane border glass')
assert(get(studioTheme).prefs.system.warn === '#f9e2af', 'catppuccin mocha warn')
assert(get(studioTheme).prefs.material.border === 0.1, 'catppuccin mocha border')
assert(get(studioTheme).prefs.chromaDerive.rinkGlowStrength === 0.5, 'catppuccin mocha rink glow')

setStudioThemeMode('light')
applyThemePreset('frost')
const frostChrome = get(studioTheme).prefs.anchors.chrome
applyThemePreset('glacier')
assert(get(studioTheme).prefs.anchors.chrome === frostChrome, 'archived glacier is no-op on coach apply')

applyThemePreset('nocturne')
assert(get(studioTheme).prefs.presetId === 'nocturne', 'nocturne stores presetId')
assert(get(studioTheme).prefs.mode === 'dark', 'nocturne forces dark mode')
assert(get(studioTheme).prefs.anchors.surface === '#16182a', 'nocturne dark anchors on apply')

setStudioThemeMode('light')
assert(get(studioTheme).prefs.presetId === 'ice', 'nocturne light toggle falls back to ice')
assert(get(studioTheme).prefs.mode === 'light', 'ice light after nocturne fallback')

applyThemePreset('lavender')
assert(get(studioTheme).prefs.presetId === 'lavender', 'lavender preset id')
assert(get(studioTheme).prefs.mode === 'light', 'lavender forces light')
assert(get(studioTheme).prefs.anchors.chrome === '#8f7a9e', 'lavender chrome')

setStudioThemeMode('dark')
assert(get(studioTheme).prefs.presetId === 'ice', 'lavender dark toggle falls back to ice')
assert(get(studioTheme).prefs.mode === 'dark', 'ice dark after lavender fallback')

applyThemePreset('ember')
assert(get(studioTheme).prefs.presetId === 'lavender', 'ember redirect applies lavender')
assert(get(studioTheme).prefs.mode === 'light', 'ember redirect forces light')

applyThemePreset('quicksilver')
assert(get(studioTheme).prefs.presetId === 'quicksilver', 'quicksilver stores presetId')
assert(get(studioTheme).prefs.mode === 'dark', 'quicksilver forces dark')
assert(get(studioTheme).prefs.anchors.surface === '#14181c', 'quicksilver dark anchors')

setStudioThemeMode('light')
assert(get(studioTheme).prefs.presetId === 'ice', 'quicksilver light toggle falls back to ice')

applyThemePreset('nocturne')
setStudioThemeMode('dark')
assert(get(studioTheme).prefs.presetId === 'nocturne', 'presetId preserved on dark re-toggle')
assert(get(studioTheme).prefs.mode === 'dark', 'nocturne stays dark')
assert(get(studioTheme).prefs.anchors.surface === '#16182a', 'nocturne dark anchors')

applyThemePreset('frost')
setStudioThemeMode('dark')
assert(get(studioTheme).prefs.presetId === 'frost', 'frost presetId on dark toggle')
assert(get(studioTheme).prefs.material.border === 0, 'dark material border locked to 0')
assert(get(studioTheme).prefs.material.veilStrength === 0.3, 'dark frost veil from derive')
assert(get(studioTheme).prefs.material.glowStrength === 0, 'material glow preserved on mode toggle')

setStudioThemePrefs({
  material: { ...get(studioTheme).prefs.material, veilStrength: 0.55 },
  chromaDerive: { iceDepth: 0.4 },
})
setStudioThemeMode('light')
assert(get(studioTheme).prefs.material.veilStrength === 0.55, 'custom veil survives mode toggle')
assert(get(studioTheme).prefs.chromaDerive.iceDepth === 0.4, 'custom ice depth survives mode toggle')

applyThemePreset('frost')
setStudioThemePrefs({ anchors: { ...get(studioTheme).prefs.anchors, path: '#00ff00' }, presetId: 'frost' })
assert(get(studioTheme).prefs.presetId === null, 'stale presetId cleared on prefs save')
setStudioThemeMode('dark')
assert(get(studioTheme).prefs.anchors.path === '#00ff00', 'custom anchors kept on mode toggle')

applyThemePreset('frost')
setStudioThemeMode('dark')
assert(get(studioTheme).prefs.presetId === 'frost', 'frost presetId on dark toggle')
assert(get(studioTheme).prefs.anchors.surface === '#141e26', 'frost dark anchors via toggle')

applyThemePreset('dark-proof')
assert(get(studioTheme).prefs.mode === 'dark', 'legacy dark-proof → ice dark')
assert(get(studioTheme).prefs.anchors.surface === '#182230', 'ice dark anchors')

setStudioThemePrefs({ system: { warn: '#c45a00' } })
assert(get(studioTheme).output.cssVars['--warn'] === '#c45a00', 'dark: warn picker drives warn')
assert(
  get(studioTheme).output.cssVars['--fail'] === DEFAULT_THEME_INPUT.status.error,
  'dark: warn picker does not recolor destructive error',
)
setStudioThemePrefs({ system: { error: '#d12a3a' } })
assert(get(studioTheme).output.cssVars['--fail'] === '#d12a3a', 'dark: error picker drives fail')

resetStudioThemePrefs()
assert(get(studioTheme).output.accents.teal === DEFAULT_THEME_INPUT.anchors.path, 'reset restores path')
assert(
  get(studioTheme).prefs.chromaDerive.iceDepth === defaultChromaDeriveForPreset('ice', 'light').iceDepth,
  'reset restores ice depth',
)
assert(get(studioTheme).prefs.material.pane.kind === 'solid', 'reset restores solid pane border')
assert(!studioThemeIsCustom(), 'reset clears custom flag')

applyThemePreset('frost')
const solidBorder = get(studioTheme).output.cssVars['--material-pane-border']
assert(solidBorder !== 'var(--material-list-border)', 'solid pane border uses pipeline frost stroke')
setStudioThemePrefs({ material: { ...get(studioTheme).prefs.material, pane: { kind: 'glass' } } })
assert(get(studioTheme).prefs.material.pane.kind === 'glass', 'pane border glass pref persists')
assert(
  get(studioTheme).output.cssVars['--material-pane-border'] === 'var(--material-list-border)',
  'glass pane border uses list frost tokens',
)
assert(
  get(studioTheme).output.cssVars['--material-pane-bg'] === 'var(--surface-glass-faint)',
  'glass pane fill uses surface-glass-faint',
)
setStudioThemePrefs({ material: { ...get(studioTheme).prefs.material, pane: { kind: 'solid' } } })
assert(
  get(studioTheme).output.cssVars['--material-pane-border'] === solidBorder,
  'solid pane border restores pipeline stroke',
)

console.log('[SUCCESS]: studio-theme-test passed')
