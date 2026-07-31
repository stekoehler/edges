import { get } from 'svelte/store'
import { setStudioThemePrefs, studioTheme } from '../src/lib/studio/studioTheme'
import { buildTheme } from '../src/lib/theme/buildTheme'
import defaultInput from '../src/lib/theme/anchors.default.json'

const purple = '#d000fa'
setStudioThemePrefs({ anchors: { ...get(studioTheme).prefs.anchors, chrome: purple } })
const s = get(studioTheme)
console.log('chrome pref:', s.prefs.anchors.chrome)
console.log('--accent:', s.output.cssVars['--accent'])

const anchorsTint = { ...defaultInput.anchors, tint: purple, chrome: '#769fcd' }
const outTint = buildTheme({ ...defaultInput, anchors: anchorsTint, glass: defaultInput.glass })
console.log('purple tint - frost:', outTint.cssVars['--frost'], 'ice:', outTint.cssVars['--ice'])

const anchorsChrome = { ...defaultInput.anchors, tint: '#769fcd', chrome: purple }
const outChrome = buildTheme({ ...defaultInput, anchors: anchorsChrome, glass: defaultInput.glass })
console.log('purple chrome - accent:', outChrome.cssVars['--accent'], 'frost:', outChrome.cssVars['--frost'])
