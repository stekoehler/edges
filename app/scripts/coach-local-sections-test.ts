/** Coach-local section adapters — full snapshot + registry drift guard. */

import { get } from 'svelte/store'

import { athleteProfile, setAthleteProfile } from '../src/lib/document/domains/athleteStore'
import { grantConsent } from '../src/lib/governance/consent'
import { getInstallId } from '../src/lib/package/localAuthor'
import {
  COACH_PREFS_STORAGE_KEY,
  loadCoachPrefsDocument,
  saveCoachPrefsDocument,
} from '../src/lib/preferences/coachPrefs'
import {
  applyCoachLocalSnapshot,
  assertCoachLocalRegistryCoverage,
  collectCoachLocalSnapshot,
  collectCoachPrefsThemeSnapshot,
} from '../src/lib/preferences/coachLocalSections'
import {
  DOCK_LAYOUT_STORAGE_KEY,
  PANE_LAYOUT_STORAGE_KEY,
} from '../src/lib/preferences/layoutPrefs'
import { ATHLETE_PROFILE_STORAGE_KEY } from '../src/lib/preferences/athletePrefs'
import { studioShortcuts } from '../src/lib/preferences/shortcutPrefs'
import { saveDockLayout } from '../src/lib/studio/dockLayout'
import { savePaneLayout, type PaneLayout } from '../src/lib/studio/layout'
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
import type { AthleteProfile } from '../src/lib/types-athlete'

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
const ATTESTOR_KEY = 'edges.governance.attestorId'

function wipeCoachLocalKeys() {
  localStorage.removeItem(COACH_PREFS_STORAGE_KEY)
  localStorage.removeItem(THEME_KEY)
  localStorage.removeItem(USER_THEMES_STORAGE_KEY)
  localStorage.removeItem(DOCK_LAYOUT_STORAGE_KEY)
  localStorage.removeItem(PANE_LAYOUT_STORAGE_KEY)
  localStorage.removeItem(ATHLETE_PROFILE_STORAGE_KEY)
}

assertCoachLocalRegistryCoverage()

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

saveDockLayout({
  leftRatio: 0.3,
  rightRatio: 0.25,
  builderRatio: 0.2,
  timelineRatio: 0.35,
  minimized: { athlete: false, builder: false, protocol: true, timeline: false },
})

const paneLayout: PaneLayout = {
  athlete: { x: 20, y: 80, w: 300, h: 400 },
  builder: { x: 340, y: 100, w: 600, h: 120 },
  timeline: { x: 20, y: 500, w: 900, h: 200 },
  protocol: { x: 940, y: 80, w: 320, h: 500 },
}
savePaneLayout(paneLayout)

const athlete: AthleteProfile = {
  athleteId: 'settings-export-test',
  label: 'Export Test Skater',
  discipline: 'women',
  roster: { jumps: [], spins: [], steps: [] },
  planning: { glideSpeedPreset: 'custom', glideSpeedMps: 5.5 },
  provenance: {
    consent: { status: 'granted', grantedAt: '2026-01-01T00:00:00.000Z' },
    primarySource: 'coach-manual',
  },
}
setAthleteProfile(grantConsent(athlete))

localStorage.setItem(ATTESTOR_KEY, 'test-attestor-fixed')
const installBefore = getInstallId()
const attestorBefore = localStorage.getItem(ATTESTOR_KEY)

const snapshot = collectCoachLocalSnapshot()
assert(snapshot.coachPrefs.overlayTemplates?.tpl1?.label === 'Test template', 'collect overlay templates')
assert(snapshot.dockLayout.leftRatio === 0.3, 'collect dock layout')
assert(snapshot.paneLayout.builder.w === 600, 'collect pane layout')
assert(snapshot.athleteProfile?.athleteId === 'settings-export-test', 'collect athlete')
assert(snapshot.athleteProfile?.provenance?.consent?.status === 'granted', 'collect consent')

// Slice 2 partial round-trip (prefs, theme, userThemes)
const partial = collectCoachPrefsThemeSnapshot()
wipeCoachLocalKeys()
applyCoachLocalSnapshot(
  {
    ...partial,
    dockLayout: snapshot.dockLayout,
    paneLayout: snapshot.paneLayout,
    athleteProfile: snapshot.athleteProfile,
  },
  { sections: ['coachPrefs', 'theme', 'userThemes'] },
)
const partialRestored = collectCoachPrefsThemeSnapshot()
assert(partialRestored.coachPrefs.studio.blockPathTimeOverlap === true, 'restore coachPrefs partial')
assert(partialRestored.userThemes.length === 1, 'restore user themes partial')
assert(!prefsEqual(partialRestored.theme, baseTheme), 'restore theme partial')

// Full snapshot round-trip
wipeCoachLocalKeys()
applyCoachLocalSnapshot(snapshot)
const restored = collectCoachLocalSnapshot()
assert(restored.dockLayout.leftRatio === 0.3, 'restore dock layout')
assert(restored.paneLayout.builder.w === 600, 'restore pane layout')
assert(restored.athleteProfile?.athleteId === 'settings-export-test', 'restore athlete')
assert(restored.athleteProfile?.provenance?.consent?.status === 'granted', 'restore consent')
assert(get(studioShortcuts).rippleHoldCode === snapshot.coachPrefs.shortcuts?.rippleHoldCode, 'shortcuts hydrated')
assert(getInstallId() === installBefore, 'install id unchanged')
assert(localStorage.getItem(ATTESTOR_KEY) === attestorBefore, 'attestor id unchanged')

wipeCoachLocalKeys()
console.log('[SUCCESS]: coach-local-sections-test passed')
