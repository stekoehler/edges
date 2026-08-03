/** Athlete profile persistence seam (WP-B B4). */

import type { AthletePlanning, AthleteProfile } from '../types-athlete'

/** @deprecated Single-slot legacy key — one profile, shared by every open program (the bug:
 *  see ATHLETE_PROFILES_STORAGE_KEY). Kept only as a one-time migration source. */
export const ATHLETE_PROFILE_STORAGE_KEY = 'edges.studio.athlete.v1'

/** Per-athlete-id dictionary — `{ [athleteId]: AthleteProfile }`. A program links to one entry
 *  via `meta.athleteId`; switching which program is open switches which entry is active. */
export const ATHLETE_PROFILES_STORAGE_KEY = 'edges.studio.athletes.v1'

export const DEFAULT_ATHLETE_PLANNING: AthletePlanning = {
  glideSpeedPreset: 'auto',
}

function readProfileDictionary(): Record<string, AthleteProfile> {
  try {
    const raw = localStorage.getItem(ATHLETE_PROFILES_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Record<string, AthleteProfile>
  } catch {
    /* ignore */
  }
  return {}
}

function writeProfileDictionary(all: Record<string, AthleteProfile>): void {
  try {
    localStorage.setItem(ATHLETE_PROFILES_STORAGE_KEY, JSON.stringify(all))
  } catch {
    /* ignore */
  }
}

export function loadAthleteProfileById(athleteId: string | undefined | null): AthleteProfile | null {
  if (!athleteId) return null
  return readProfileDictionary()[athleteId] ?? null
}

export function saveAthleteProfileById(profile: AthleteProfile): void {
  if (!profile.athleteId) return
  const all = readProfileDictionary()
  all[profile.athleteId] = profile
  writeProfileDictionary(all)
}

export function deleteAthleteProfileById(athleteId: string): void {
  const all = readProfileDictionary()
  if (!(athleteId in all)) return
  delete all[athleteId]
  writeProfileDictionary(all)
}

export function listAthleteProfileIds(): string[] {
  return Object.keys(readProfileDictionary())
}

/**
 * One-time migration: the old single-slot key held exactly one profile, shared by every
 * program. Seed the dictionary from it (keyed by that profile's own athleteId) so existing
 * coaches don't lose their current athlete when this ships — never overwrites an existing
 * dictionary entry for that id, so it can't clobber data recovered/edited under the new scheme.
 */
export function migrateLegacySingleAthleteProfile(): void {
  try {
    const raw = localStorage.getItem(ATHLETE_PROFILE_STORAGE_KEY)
    if (!raw) return
    const legacy = JSON.parse(raw) as AthleteProfile
    if (!legacy?.athleteId) return
    const all = readProfileDictionary()
    if (legacy.athleteId in all) return
    all[legacy.athleteId] = legacy
    writeProfileDictionary(all)
  } catch {
    /* ignore */
  }
}
