/** User theme save/load round-trip. */

import {
  applyUserTheme,
  deleteUserTheme,
  exportThemeBundle,
  importThemeBundle,
  loadUserThemes,
  prefsEqual,
  saveUserAppearance,
  USER_THEMES_MAX,
} from '../src/lib/studio/userThemes'
import { defaultStudioThemePrefs } from '../src/lib/studio/studioTheme'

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

const STORAGE = 'edges.studio.userThemes.v1'

function clearStorage() {
  localStorage.removeItem(STORAGE)
}

clearStorage()

const base = defaultStudioThemePrefs()
const saved = saveUserAppearance('Test Ice', base)
assert(saved.label === 'Test Ice', 'save returns bundle')
assert(loadUserThemes().length === 1, 'list after save')

const applied = applyUserTheme(saved)
assert(prefsEqual(applied, base), 'apply round-trip prefs')

const exported = exportThemeBundle(base, 'Export test')
const imported = importThemeBundle(exported)
assert(prefsEqual(imported.prefs, base), 'export/import identity')

try {
  importThemeBundle('{ "bundleVersion": 99 }')
  assert(false, 'reject bad version')
} catch {
  /* expected */
}

try {
  importThemeBundle('not json')
  assert(false, 'reject malformed json')
} catch {
  /* expected */
}

for (let i = 0; i < USER_THEMES_MAX + 3; i++) {
  saveUserAppearance(`Theme ${i}`, base)
}
assert(loadUserThemes().length === USER_THEMES_MAX, 'cap at max saves')

deleteUserTheme(saved.id)
clearStorage()

console.log('[SUCCESS]: user-theme-test passed')
