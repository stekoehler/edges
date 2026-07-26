/** Apply athlete profile fields onto program.meta before pack (WP-02). */

import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument } from '../types'

export const ATHLETE_FILENAME = 'athlete.json'

/** Fixture/demo sentinel — treat as empty for identity sync. */
export const PLACEHOLDER_SKATER = '[skater]'

export function isPlaceholderSkater(name: string | undefined | null): boolean {
  if (!name?.trim()) return true
  return name.trim().toLowerCase() === PLACEHOLDER_SKATER.toLowerCase()
}

export function applyAthleteMetaToProgram(
  program: ProgramDocument,
  profile: AthleteProfile,
): ProgramDocument {
  const skater = program.meta?.skater?.trim()
  const effectiveSkater = isPlaceholderSkater(skater) ? undefined : skater
  return {
    ...program,
    meta: {
      ...program.meta,
      athleteId: profile.athleteId,
      skater: effectiveSkater || profile.label.trim() || undefined,
    },
  }
}
