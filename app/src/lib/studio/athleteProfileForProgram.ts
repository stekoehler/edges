/** Resolve athlete profile for pack/library stamp — no document/core imports (breaks storage cycle). */

import { loadAthleteProfileById } from '../preferences/athletePrefs'
import type { ProgramDocument } from '../types'
import type { AthleteProfile } from '../types-athlete'

/**
 * PCS / library stamp — looks up the per-athlete-id dictionary (`athletePrefs.ts`) by
 * `program.meta.athleteId`, same as `athleteStore.ts`'s live resolution. A program with no
 * linked athlete gets no profile (never falls back to "whatever's cached globally") — that
 * fallback was the bug: it let one program's PCS leak into another's library/pack stamp.
 */
export function resolveAthleteProfileForProgram(
  program?: ProgramDocument | null,
): AthleteProfile | null {
  return loadAthleteProfileById(program?.meta?.athleteId)
}
