/** Coach-local duration defaults (WP-D) — persisted in coachPrefs.v1. */

import { writable, get } from 'svelte/store'

import {
  setRuntimeDurationDefaults,
  setRuntimeElementDurationOverrides,
} from '../studio/durationDefaults'
import {
  CANONICAL_DURATION_DEFAULTS,
  type DurationDefaults,
  type ElementDurationOverrides,
} from '../studio/durationConstants'
import { DEFAULT_STUDIO_CONFIG } from '../studio/studioConfig'
import { loadCoachPrefsDocument, saveCoachPrefsDocument } from './coachPrefs'

export function loadDurationDefaultsFromPrefs(): DurationDefaults {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return { ...CANONICAL_DURATION_DEFAULTS, ...doc.durations }
}

export function loadElementDurationOverridesFromPrefs(): ElementDurationOverrides {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  return { ...doc.elementDurations }
}

const initial = loadDurationDefaultsFromPrefs()
const initialElement = loadElementDurationOverridesFromPrefs()
setRuntimeDurationDefaults(initial)
setRuntimeElementDurationOverrides(initialElement)

export const durationDefaults = writable<DurationDefaults>(initial)
export const elementDurationOverrides = writable<ElementDurationOverrides>(initialElement)

function persistDurationPrefs(
  durations: DurationDefaults,
  elementDurations: ElementDurationOverrides,
): void {
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  saveCoachPrefsDocument({ ...doc, durations, elementDurations })
}

export function setDurationDefaults(patch: Partial<DurationDefaults>): void {
  durationDefaults.update((current) => {
    const next = { ...current, ...patch }
    setRuntimeDurationDefaults(next)
    persistDurationPrefs(next, get(elementDurationOverrides))
    return next
  })
}

export function setElementDurationOverride(code: string, durationSec: number): void {
  const normalized = code.trim()
  if (!normalized) return
  elementDurationOverrides.update((current) => {
    const next = { ...current, [normalized]: durationSec }
    setRuntimeElementDurationOverrides(next)
    persistDurationPrefs(get(durationDefaults), next)
    return next
  })
}

export function removeElementDurationOverride(code: string): void {
  elementDurationOverrides.update((current) => {
    if (!(code in current)) return current
    const next = { ...current }
    delete next[code]
    setRuntimeElementDurationOverrides(next)
    persistDurationPrefs(get(durationDefaults), next)
    return next
  })
}

export function resetDurationDefaults(): void {
  const next = { ...CANONICAL_DURATION_DEFAULTS }
  const nextElement: ElementDurationOverrides = {}
  setRuntimeDurationDefaults(next)
  setRuntimeElementDurationOverrides(nextElement)
  durationDefaults.set(next)
  elementDurationOverrides.set(nextElement)
  const doc = loadCoachPrefsDocument(DEFAULT_STUDIO_CONFIG)
  saveCoachPrefsDocument({ ...doc, durations: next, elementDurations: nextElement })
}

export function getDurationDefaults(): DurationDefaults {
  return get(durationDefaults)
}

export function getElementDurationOverrides(): ElementDurationOverrides {
  return get(elementDurationOverrides)
}
