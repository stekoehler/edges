/** Coach settings export → wipe → import round-trip (core deliverable). */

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
  exportCoachSettingsBundle,
  importCoachSettingsBundle,
  parseCoachSettingsBundle,
  CoachSettingsFileError,
} from '../src/lib/preferences/coachSettings'
import { collectCoachLocalSnapshot } from '../src/lib/preferences/coachLocalSections'
import {
  DOCK_LAYOUT_STORAGE_KEY,
  PANE_LAYOUT_STORAGE_KEY,
} from '../src/lib/preferences/layoutPrefs'
import { ATHLETE_PROFILE_STORAGE_KEY } from '../src/lib/preferences/athletePrefs'
import { saveDockLayout } from '../src/lib/studio/dockLayout'
import { savePaneLayout, type PaneLayout } from '../src/lib/studio/layout'
import { DEFAULT_STUDIO_CONFIG, setStudioConfig } from '../src/lib/studio/studioConfig'
import {
  defaultStudioThemePrefs,
  initStudioTheme,
  setStudioThemePrefs,
} from '../src/lib/studio/studioTheme'
import { saveUserAppearance } from '../src/lib/studio/userThemes'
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
const THEME_LEGACY_V2 = 'edges.studio.theme.v2'
const THEME_LEGACY_V1 = 'edges.studio.theme.v1'
const ATTESTOR_KEY = 'edges.governance.attestorId'

function wipeCoachLocalKeys() {
  for (const key of [
    COACH_PREFS_STORAGE_KEY,
    THEME_KEY,
    THEME_LEGACY_V2,
    THEME_LEGACY_V1,
    'edges.studio.userThemes.v1',
    DOCK_LAYOUT_STORAGE_KEY,
    PANE_LAYOUT_STORAGE_KEY,
    ATHLETE_PROFILE_STORAGE_KEY,
  ]) {
    localStorage.removeItem(key)
  }
}

initStudioTheme()
const baseTheme = defaultStudioThemePrefs()
setStudioThemePrefs({ ...baseTheme, anchors: { ...baseTheme.anchors, chrome: '#445566' }, presetId: null })

const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
saveCoachPrefsDocument({
  ...doc,
  studio: { ...doc.studio, showBeatGrid: true, uiScale: 'large' },
  overlayTemplates: {
    rt: { id: 'rt', label: 'Roundtrip', schemaVersion: 2, rules: [] },
  },
})
setStudioConfig({ showBeatGrid: true, uiScale: 'large' })
saveUserAppearance('Roundtrip look', baseTheme)
saveDockLayout({
  leftRatio: 0.28,
  rightRatio: 0.22,
  builderRatio: 0.18,
  timelineRatio: 0.32,
  minimized: { athlete: false, builder: true, protocol: false, timeline: false },
})
const paneLayout: PaneLayout = {
  athlete: { x: 24, y: 90, w: 260, h: 420 },
  builder: { x: 300, y: 120, w: 500, h: 100 },
  timeline: { x: 24, y: 520, w: 800, h: 180 },
  protocol: { x: 840, y: 90, w: 300, h: 440 },
}
savePaneLayout(paneLayout)

const athlete: AthleteProfile = {
  athleteId: 'roundtrip-skater',
  label: 'Roundtrip Skater',
  discipline: 'women',
  roster: { jumps: [], spins: [], steps: [] },
  planning: { glideSpeedPreset: 'auto' },
}
setAthleteProfile(grantConsent(athlete))

localStorage.setItem(ATTESTOR_KEY, 'roundtrip-attestor')
const installBefore = getInstallId()
const attestorBefore = localStorage.getItem(ATTESTOR_KEY)
const before = collectCoachLocalSnapshot()

const json = exportCoachSettingsBundle()
assert(json.includes('"edges-coach-settings"'), 'exported format field')

wipeCoachLocalKeys()
setStudioConfig(DEFAULT_STUDIO_CONFIG)
setStudioThemePrefs(defaultStudioThemePrefs())

importCoachSettingsBundle(json)
const after = collectCoachLocalSnapshot()

assert(after.coachPrefs.studio.showBeatGrid === true, 'restore beat grid pref')
assert(after.coachPrefs.overlayTemplates?.rt?.label === 'Roundtrip', 'restore overlay template')
assert(after.dockLayout.leftRatio === 0.28, 'restore dock')
assert(after.paneLayout.builder.w === 500, 'restore pane layout')
assert(after.athleteProfile?.athleteId === 'roundtrip-skater', 'restore athlete')
assert(after.athleteProfile?.provenance?.consent?.status === 'granted', 'restore consent')
assert(JSON.stringify(after.theme.anchors) === JSON.stringify(before.theme.anchors), 'restore theme')
assert(getInstallId() === installBefore, 'install id unchanged')
assert(localStorage.getItem(ATTESTOR_KEY) === attestorBefore, 'attestor unchanged')

try {
  parseCoachSettingsBundle(JSON.stringify({ formatVersion: '0.4', events: [] }))
  assert(false, 'reject program json')
} catch (err) {
  assert(err instanceof CoachSettingsFileError, 'program reject type')
}

console.log('[SUCCESS]: coach-settings-roundtrip-test passed')
