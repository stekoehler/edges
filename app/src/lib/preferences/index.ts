export type { PreferenceDef, PreferenceScope, PreferenceSection } from './types'
export {
  COACH_SETTINGS_FORMAT,
  COACH_SETTINGS_SCHEMA_VERSION,
  type CoachSettingsBundle,
  type CoachSettingsPayload,
} from './coachSettingsTypes'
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
export { ATHLETE_PROFILE_STORAGE_KEY, DEFAULT_ATHLETE_PLANNING } from './athletePrefs'
export {
  durationDefaults,
  getDurationDefaults,
  loadDurationDefaultsFromPrefs,
  resetDurationDefaults,
  setDurationDefaults,
} from './durationPrefs'
export {
  DOCK_LAYOUT_STORAGE_KEY,
  LAYOUT_GEOMETRY_RESET_EVENT,
  PANE_LAYOUT_STORAGE_KEY,
  clearDockLayoutStorage,
  clearPaneLayoutStorage,
  readDockLayoutRaw,
  readPaneLayoutRaw,
  writeDockLayoutRaw,
  writePaneLayoutRaw,
} from './layoutPrefs'
export {
  applyCoachLocalSnapshot,
  applyCoachPrefsThemeSnapshot,
  coachLocalSectionIds,
  collectCoachLocalSnapshot,
  collectCoachPrefsThemeSnapshot,
  type ApplyCoachLocalOptions,
  type CoachLocalSectionId,
} from './coachLocalSections'
export {
  appearanceSectionAtDefaults,
  athletePlanningAtDefaults,
  layoutSectionAtDefaults,
  resetLayoutGeometryPreferences,
  resetPreferencesSection,
  studioSectionAtDefaults,
  timelineSectionAtDefaults,
} from './reset'
