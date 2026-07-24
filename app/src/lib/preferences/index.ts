export type { PreferenceDef, PreferenceScope, PreferenceSection } from './types'
export { PREFERENCE_REGISTRY, preferenceIds, preferencesInSection } from './registry'
export {
  COACH_PREFS_STORAGE_KEY,
  COACH_PREFS_VERSION,
  LEGACY_STUDIO_PREFS_KEY,
  defaultCoachPrefsDocument,
  loadCoachPrefsDocument,
  saveCoachPrefsDocument,
  writeCoachPrefsStudio,
  type CoachPrefsDocument,
} from './coachPrefs'
export { resetPreferencesSection, studioSectionAtDefaults, timelineSectionAtDefaults } from './reset'
