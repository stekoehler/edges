/** Coach-local duration defaults (WP-D) — persisted in coachPrefs.v1. */

import { writable, get } from 'svelte/store'

import { setRuntimeDurationDefaults } from '../studio/durationDefaults'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
} from '../studio/durationConstants'
import { DEFAULT_STUDIO_CONFIG } from '../studio/studioConfig'
import { loadCoachPrefsDocument, saveCoachPrefsDocument } from './coachPrefs'

export function loadDurationDefaultsFromPrefs(): DurationDefaults {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return { ...CANONICAL_DURATION_DEFAULTS, ...doc.durations }
}

const initial = loadDurationDefaultsFromPrefs()
setRuntimeDurationDefaults(initial)

export const durationDefaults = writable<DurationDefaults>(initial)

export function setDurationDefaults(patch: Partial<DurationDefaults>): void {
  durationDefaults.update((current) => {
    const next = { ...current, ...patch }
    setRuntimeDurationDefaults(next)
    const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
    saveCoachPrefsDocument({ ...doc, durations: next })
    return next
  })
}

export function resetDurationDefaults(): void {
  const next = { ...CANONICAL_DURATION_DEFAULTS }
  setRuntimeDurationDefaults(next)
  durationDefaults.set(next)
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  saveCoachPrefsDocument({ ...doc, durations: next })
}

export function getDurationDefaults(): DurationDefaults {
  return get(durationDefaults)
}
