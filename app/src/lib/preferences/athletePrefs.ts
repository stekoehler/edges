/** Athlete profile persistence seam (WP-B B4). */

import type { AthletePlanning } from '../types-athlete'

export const ATHLETE_PROFILE_STORAGE_KEY = 'edges.studio.athlete.v1'

export const DEFAULT_ATHLETE_PLANNING: AthletePlanning = {
  glideSpeedPreset: 'auto',
}
