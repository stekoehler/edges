/** Coach-local section adapters — prefs, theme, userThemes round-trip (slice 2). */

import { get } from 'svelte/store'

import { athleteProfile } from '../src/lib/document/domains/athleteStore'
import {
  COACH_PREFS_STORAGE_KEY,
  loadCoachPrefsDocument,
  saveCoachPrefsDocument,
} from '../src/lib/preferences/coachPrefs'
import {
  applyCoachPrefsThemeSnapshot,
  collectCoachPrefsThemeSnapshot,
} from '../src/lib/preferences/coachLocalSections'
import { studioShortcuts } from '../src/lib/preferences/shortcutPrefs'
import { DEFAULT_STUDIO_CONFIG, setStudioConfig } from '../src/lib/studio/studioConfig'
import {
  defaultStudioThemePrefs,
  initStudioTheme,
  setStudioThemePrefs,
} from '../src/lib/studio/studioTheme'
import {
  loadUserThemes,
  prefsEqual,
  saveUserAppearance,
  USER_THEMES_STORAGE_KEY,
} from '../src/lib/studio/userThemes'

if (typeof localStorage === 'undefined') {
  const store = new Map<string, string>()
  ;(globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
    removeItem(key: string) {
      store.delete(key)
    },
    key() {
      return null
    },
  }
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const THEME_KEY = 'edges.studio.theme.v3'

function wipePrefsThemeKeys() {
  localStorage.removeItem(COACH_PREFS_STORAGE_KEY)
  localStorage.removeItem(THEME_KEY)
  localStorage.removeItem(USER_THEMES_STORAGE_KEY)
}

initStudioTheme()

const baseTheme = defaultStudioThemePrefs()
setStudioThemePrefs({
  ...baseTheme,
  anchors: { ...baseTheme.anchors, chrome: '#112233' },
  presetId: null,
})

const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
saveCoachPrefsDocument({
  ...doc,
  studio: { ...doc.studio, blockPathTimeOverlap: true, uiScale: 'large' },
  overlayTemplates: {
    tpl1: {
      id: 'tpl1',
      label: 'Test template',
      schemaVersion: 2,
      rules: [],
    },
  },
})
setStudioConfig({ ...doc.studio, blockPathTimeOverlap: true, uiScale: 'large' })

saveUserAppearance('Backup look', baseTheme)

const snapshot = collectCoachPrefsThemeSnapshot()
assert(snapshot.coachPrefs.studio.blockPathTimeOverlap === true, 'collect coachPrefs')
assert(snapshot.coachPrefs.overlayTemplates?.tpl1?.label === 'Test template', 'collect overlay templates')
assert(snapshot.userThemes.length === 1, 'collect user themes')
assert(!prefsEqual(snapshot.theme, baseTheme), 'collect theme mutation')

wipePrefsThemeKeys()
setStudioConfig(DEFAULT_STUDIO_CONFIG)
setStudioThemePrefs(defaultStudioThemePrefs())

applyCoachPrefsThemeSnapshot(snapshot)

const restored = collectCoachPrefsThemeSnapshot()
assert(restored.coachPrefs.studio.blockPathTimeOverlap === true, 'restore coachPrefs')
assert(restored.coachPrefs.studio.uiScale === 'large', 'restore uiScale')
assert(restored.coachPrefs.overlayTemplates?.tpl1?.label === 'Test template', 'restore overlay templates')
assert(restored.userThemes.length === 1, 'restore user themes')
assert(restored.userThemes[0].label === 'Backup look', 'restore user theme label')
assert(
  JSON.stringify(restored.theme.anchors) === JSON.stringify(snapshot.theme.anchors),
  'restore theme anchors',
)

const reloadedDoc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
assert(reloadedDoc.studio.blockPathTimeOverlap === true, 'coachPrefs persisted')
assert(loadUserThemes().length === 1, 'user themes persisted')
assert(get(studioShortcuts).rippleHoldCode === snapshot.coachPrefs.shortcuts?.rippleHoldCode, 'shortcuts hydrated')

wipePrefsThemeKeys()
console.log('[SUCCESS]: coach-local-sections-test passed')
