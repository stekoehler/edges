/** Portable coach-settings bundle types (allow-listed payload only). */

import type { DockLayoutState } from '../studio/dockLayout'
import type { PaneLayout } from '../studio/layout'
import type { StudioThemePrefs } from '../studio/studioTheme'
import type { ThemeBundle } from '../studio/userThemes'
import type { AthleteProfile } from '../types-athlete'
import type { CoachPrefsDocument } from './coachPrefs'

export const COACH_SETTINGS_FORMAT = 'edges-coach-settings' as const
export const COACH_SETTINGS_SCHEMA_VERSION = 1 as const

export interface CoachSettingsPayload {
  coachPrefs: CoachPrefsDocument
  theme: StudioThemePrefs
  userThemes: ThemeBundle[]
  dockLayout: DockLayoutState
  paneLayout: PaneLayout
  athleteProfile: AthleteProfile | null
}

export interface CoachSettingsBundle {
  format: typeof COACH_SETTINGS_FORMAT
  schemaVersion: typeof COACH_SETTINGS_SCHEMA_VERSION
  /** Tool string, e.g. edges-app/0.1.0 */
  exportedBy: string
  exportedAt: string
  payload: CoachSettingsPayload
}
