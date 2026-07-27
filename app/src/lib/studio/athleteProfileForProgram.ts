/** Resolve athlete profile for pack/library stamp — no document/core imports (breaks storage cycle). */

import { ATHLETE_PROFILE_STORAGE_KEY } from '../preferences/athletePrefs'
import type { ProgramDocument } from '../types'
import type { AthleteProfile } from '../types-athlete'

function loadAthleteProfileFromStorage(): AthleteProfile | null {
  try {
    const raw = localStorage.getItem(ATHLETE_PROFILE_STORAGE_KEY)
    if (raw) return JSON.parse(raw) as AthleteProfile
  } catch {
    /* ignore */
  }
  return null
}

/** PCS / library stamp — match program.meta.athleteId when set. */
export function resolveAthleteProfileForProgram(
  program?: ProgramDocument | null,
): AthleteProfile | null {
  const athleteId = program?.meta?.athleteId
  const cached = loadAthleteProfileFromStorage()
  if (cached && (!athleteId || cached.athleteId === athleteId)) return cached
  return cached
}
