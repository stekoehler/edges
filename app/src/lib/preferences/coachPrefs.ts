/** Versioned coach preferences bucket (WP-B). Studio fields migrate from legacy prefs.v2. */

import type { StudioConfig } from '../studio/studioConfig'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type ElementDurationOverrides,
} from '../studio/durationConstants'

export const COACH_PREFS_STORAGE_KEY = 'edges.studio.coachPrefs.v1'
export const LEGACY_STUDIO_PREFS_KEY = 'edges.studio.prefs.v2'

export const COACH_PREFS_VERSION = 1 as const

export interface CoachPrefsDocument {
  version: typeof COACH_PREFS_VERSION
  studio: StudioConfig
  durations: DurationDefaults
  elementDurations: ElementDurationOverrides
}

export function defaultCoachPrefsDocument(defaultStudio: StudioConfig): CoachPrefsDocument {
  return {
    version: COACH_PREFS_VERSION,
    studio: { ...defaultStudio },
    durations: { ...CANONICAL_DURATION_DEFAULTS },
    elementDurations: {},
  }
}

function readLegacyStudioPrefs(): Partial<StudioConfig> | null {
  try {
    const raw = localStorage.getItem(LEGACY_STUDIO_PREFS_KEY)
    if (!raw) return null
    return JSON.parse(raw) as Partial<StudioConfig>
  } catch {
    return null
  }
}

export function loadCoachPrefsDocument(defaultStudio: StudioConfig): CoachPrefsDocument {
  try {
    const raw = localStorage.getItem(COACH_PREFS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CoachPrefsDocument>
      if (parsed.version === COACH_PREFS_VERSION && parsed.studio) {
        return {
          version: COACH_PREFS_VERSION,
          studio: { ...defaultStudio, ...parsed.studio },
          durations: { ...CANONICAL_DURATION_DEFAULTS, ...parsed.durations },
          elementDurations: { ...parsed.elementDurations },
        }
      }
    }
  } catch {
    /* migrate below */
  }

  const legacy = readLegacyStudioPrefs()
  const doc = defaultCoachPrefsDocument(defaultStudio)
  if (legacy) {
    doc.studio = { ...defaultStudio, ...legacy }
  }
  saveCoachPrefsDocument(doc)
  return doc
}

export function saveCoachPrefsDocument(doc: CoachPrefsDocument): void {
  try {
    localStorage.setItem(COACH_PREFS_STORAGE_KEY, JSON.stringify(doc))
  } catch {
    /* ignore quota errors */
  }
}

export function writeCoachPrefsStudio(studio: StudioConfig): void {
  let durations: DurationDefaults = { ...CANONICAL_DURATION_DEFAULTS }
  let elementDurations: ElementDurationOverrides = {}
  try {
    const raw = localStorage.getItem(COACH_PREFS_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CoachPrefsDocument>
      if (parsed.durations) {
        durations = { ...CANONICAL_DURATION_DEFAULTS, ...parsed.durations }
      }
      if (parsed.elementDurations) {
        elementDurations = { ...parsed.elementDurations }
      }
    }
  } catch {
    /* use canonical durations */
  }
  saveCoachPrefsDocument({
    version: COACH_PREFS_VERSION,
    studio,
    durations,
    elementDurations,
  })
}
