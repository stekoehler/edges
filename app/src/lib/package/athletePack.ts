/** Apply athlete profile fields onto program.meta before pack (WP-02). */

import type { AthleteProfile } from '../types-athlete'
import type { ProgramDocument } from '../types'

export const ATHLETE_FILENAME = 'athlete.json'

export function applyAthleteMetaToProgram(
  program: ProgramDocument,
  profile: AthleteProfile,
): ProgramDocument {
  const skater = program.meta?.skater?.trim()
  return {
    ...program,
    meta: {
      ...program.meta,
      athleteId: profile.athleteId,
      skater: skater || profile.label,
    },
  }
}
