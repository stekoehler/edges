/** Coach settings bundle parse/export guards. */

import { get } from 'svelte/store'

import { athleteProfile, setAthleteProfile } from '../src/lib/document/domains/athleteStore'
import { grantConsent } from '../src/lib/governance/consent'
import {
  exportCoachSettingsBundle,
  importCoachSettingsBundle,
  parseCoachSettingsBundle,
  CoachSettingsFileError,
} from '../src/lib/preferences/coachSettings'
import { loadCoachPrefsDocument, saveCoachPrefsDocument } from '../src/lib/preferences/coachPrefs'
import { DEFAULT_STUDIO_CONFIG, setStudioConfig } from '../src/lib/studio/studioConfig'
import { initStudioTheme } from '../src/lib/studio/studioTheme'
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

function expectError(fn: () => void, substring: string) {
  try {
    fn()
    throw new Error(`expected error containing: ${substring}`)
  } catch (err) {
    if (err instanceof Error && err.message.includes('expected error')) throw err
    assert(
      err instanceof CoachSettingsFileError && err.message.includes(substring),
      `expected CoachSettingsFileError with "${substring}", got ${err}`,
    )
  }
}

initStudioTheme()
const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
saveCoachPrefsDocument({
  ...doc,
  studio: { ...doc.studio, blockPathTimeOverlap: true },
})
setStudioConfig({ blockPathTimeOverlap: true })

const exported = exportCoachSettingsBundle()
const parsed = parseCoachSettingsBundle(exported)
assert(parsed.format === 'edges-coach-settings', 'format discriminator')
assert(parsed.payload.coachPrefs.studio.blockPathTimeOverlap === true, 'payload round-trip')

expectError(
  () => parseCoachSettingsBundle(JSON.stringify({ formatVersion: '0.4', events: [] })),
  'program',
)
expectError(
  () => parseCoachSettingsBundle(JSON.stringify({ bundleVersion: 1, prefs: { anchors: {} } })),
  'appearance',
)
expectError(() => parseCoachSettingsBundle('not json'), 'invalid JSON')

const athlete: AthleteProfile = {
  athleteId: 'parse-test',
  label: 'Parse',
  discipline: 'women',
  roster: { jumps: [], spins: [], steps: [] },
}
setAthleteProfile(grantConsent(athlete))
const withAthlete = exportCoachSettingsBundle()
importCoachSettingsBundle(withAthlete)
assert(get(athleteProfile)?.athleteId === 'parse-test', 'import restores athlete')

console.log('[SUCCESS]: coach-settings-parse-test passed')
