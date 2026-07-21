/** Runtime studio theme prefs — merge, build, hex normalize. */

import { get } from 'svelte/store'
import {
  DEFAULT_THEME_INPUT,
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
assert(defaults.derive.iceDepth === 0.8, 'default ice derive iceDepth')
assert(!studioThemeIsCustom(), 'fresh prefs not custom')

setStudioThemePrefs({ anchors: { path: '#00c8b8' } })
const themed = get(studioTheme)
assert(themed.output.accents.teal === '#00c8b8', 'path picker updates teal accent output')
assert(themed.output.cssVars['--glass-blur'] === '8px', 'default blur css var')
assert(themed.output.cssVars['--accent'] === '#007aff', 'default chrome is Apple system blue')
assert(studioThemeIsCustom(), 'patched path marks custom')

setStudioThemePrefs({ system: { warn: '#c45a00' } })
assert(get(studioTheme).output.cssVars['--fail'] === '#c45a00', 'warn picker drives fail')
assert(
  get(studioTheme).output.cssVars['--status-error'] === DEFAULT_THEME_INPUT.status.error,
  'warn picker does not recolor destructive error',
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

applyThemePreset('glacier')
assert(get(studioTheme).prefs.anchors.chrome === '#2b6ca8', 'glacier proposal template applies chrome')

applyThemePreset('nocturne')
assert(get(studioTheme).prefs.presetId === 'nocturne', 'nocturne stores presetId')
assert(get(studioTheme).prefs.mode === 'light', 'nocturne chip starts light')
assert(get(studioTheme).prefs.anchors.surface === '#f3f4f7', 'nocturne light anchors')

setStudioThemeMode('dark')
assert(get(studioTheme).prefs.presetId === 'nocturne', 'presetId preserved on mode toggle')
assert(get(studioTheme).prefs.mode === 'dark', 'mode toggle sets dark')
assert(get(studioTheme).prefs.anchors.surface === '#16182a', 'nocturne dark anchors via toggle')
assert(get(studioTheme).prefs.glass.border === 0, 'dark glass border locked to 0')
assert(get(studioTheme).prefs.derive.veilStrength === 0.12, 'derive preserved on mode toggle')
assert(get(studioTheme).prefs.derive.glowStrength === 0, 'derive preserved on mode toggle')

setStudioThemePrefs({ derive: { ...get(studioTheme).prefs.derive, veilStrength: 0.55, iceDepth: 0.4 } })
setStudioThemeMode('light')
assert(get(studioTheme).prefs.derive.veilStrength === 0.55, 'custom derive survives mode toggle')
assert(get(studioTheme).prefs.derive.iceDepth === 0.4, 'custom ice depth survives mode toggle')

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
assert(get(studioTheme).output.cssVars['--fail'] === '#c45a00', 'dark: warn picker drives fail')
assert(
  get(studioTheme).output.cssVars['--status-error'] === DEFAULT_THEME_INPUT.status.error,
  'dark: warn picker does not recolor destructive error',
)

resetStudioThemePrefs()
assert(get(studioTheme).output.accents.teal === DEFAULT_THEME_INPUT.anchors.path, 'reset restores path')
assert(get(studioTheme).prefs.derive.iceDepth === defaultDeriveForPreset('ice', 'light').iceDepth, 'reset restores ice depth')
assert(!studioThemeIsCustom(), 'reset clears custom flag')

console.log('[SUCCESS]: studio-theme-test passed')
