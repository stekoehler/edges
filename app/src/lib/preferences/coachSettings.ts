/** Portable `.edges-settings` bundle export/import (allow-listed payload). */

import { EXPORTED_BY_APP } from '../package/formatVersion'
import { setStudioThemePrefs } from '../studio/studioTheme'
import { importThemeBundle, THEME_BUNDLE_VERSION } from '../studio/userThemes'
import { applyCoachPrefsThemeSnapshot, applyCoachLocalSnapshot, collectCoachLocalSnapshot } from './coachLocalSections'
import {
  COACH_SETTINGS_FORMAT,
  COACH_SETTINGS_SCHEMA_VERSION,
  type CoachSettingsBundle,
  type CoachSettingsPayload,
} from './coachSettingsTypes'

export class CoachSettingsFileError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CoachSettingsFileError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function looksLikeProgramDocument(value: Record<string, unknown>): boolean {
  return typeof value.formatVersion === 'string' && Array.isArray(value.events)
}

function looksLikeThemeBundle(value: Record<string, unknown>): boolean {
  return value.bundleVersion === THEME_BUNDLE_VERSION && isRecord(value.prefs)
}

function validatePayload(raw: unknown): CoachSettingsPayload {
  if (!isRecord(raw)) throw new CoachSettingsFileError('Invalid settings file: missing payload')
  const required: (keyof CoachSettingsPayload)[] = [
    'coachPrefs',
    'theme',
    'userThemes',
    'dockLayout',
    'paneLayout',
    'athleteProfile',
  ]
  for (const key of required) {
    if (!(key in raw)) {
      throw new CoachSettingsFileError(`Invalid settings file: missing payload.${key}`)
    }
  }
  if (!isRecord(raw.coachPrefs) || raw.coachPrefs.version !== 1) {
    throw new CoachSettingsFileError('Invalid settings file: coachPrefs bucket')
  }
  if (!Array.isArray(raw.userThemes)) {
    throw new CoachSettingsFileError('Invalid settings file: userThemes must be an array')
  }
  return raw as unknown as CoachSettingsPayload
}

export function buildCoachSettingsBundle(payload: CoachSettingsPayload): CoachSettingsBundle {
  const bundle: CoachSettingsBundle = {
    format: COACH_SETTINGS_FORMAT,
    schemaVersion: COACH_SETTINGS_SCHEMA_VERSION,
    exportedBy: EXPORTED_BY_APP,
    exportedAt: new Date().toISOString(),
    payload,
  }
  JSON.stringify(bundle)
  return bundle
}

export function exportCoachSettingsBundle(): string {
  const bundle = buildCoachSettingsBundle(collectCoachLocalSnapshot())
  return JSON.stringify(bundle, null, 2)
}

export function parseCoachSettingsBundle(json: string): CoachSettingsBundle {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new CoachSettingsFileError('Could not parse settings file (invalid JSON)')
  }
  if (!isRecord(parsed)) {
    throw new CoachSettingsFileError('This is not an EDGES settings file')
  }
  if (looksLikeProgramDocument(parsed)) {
    throw new CoachSettingsFileError('This looks like a program (.edges), not a settings file')
  }
  if (looksLikeThemeBundle(parsed)) {
    throw new CoachSettingsFileError(
      'This is a single appearance export — use Settings → Appearance → Advanced',
    )
  }
  if (parsed.format !== COACH_SETTINGS_FORMAT) {
    throw new CoachSettingsFileError('This is not an EDGES settings file')
  }
  const schemaVersion = parsed.schemaVersion
  if (typeof schemaVersion !== 'number') {
    throw new CoachSettingsFileError('Invalid settings file: missing schema version')
  }
  if (schemaVersion > COACH_SETTINGS_SCHEMA_VERSION) {
    throw new CoachSettingsFileError(
      `Settings file schema v${schemaVersion} is newer than this app (supports v${COACH_SETTINGS_SCHEMA_VERSION})`,
    )
  }
  const payload = validatePayload(parsed.payload)
  return {
    format: COACH_SETTINGS_FORMAT,
    schemaVersion: COACH_SETTINGS_SCHEMA_VERSION,
    exportedBy: typeof parsed.exportedBy === 'string' ? parsed.exportedBy : EXPORTED_BY_APP,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    payload,
  }
}

export function importCoachSettingsBundle(json: string): void {
  const bundle = parseCoachSettingsBundle(json)
  applyCoachLocalSnapshot(bundle.payload)
}

/** Rinkside — theme + coach prefs (ui scale, glyphs) without Studio dock/pane layout. */
export function importCoachSettingsForRinkside(json: string): void {
  const bundle = parseCoachSettingsBundle(json)
  applyCoachPrefsThemeSnapshot({
    coachPrefs: bundle.payload.coachPrefs,
    theme: bundle.payload.theme,
    userThemes: bundle.payload.userThemes,
  })
}

function parseAppearanceOrSettingsJson(json: string): 'settings' | 'appearance' {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new CoachSettingsFileError('Could not parse file (invalid JSON)')
  }
  if (!isRecord(parsed)) {
    throw new CoachSettingsFileError('Invalid appearance or settings file')
  }
  if (looksLikeThemeBundle(parsed)) return 'appearance'
  if (parsed.format === COACH_SETTINGS_FORMAT) return 'settings'
  throw new CoachSettingsFileError('Unrecognized file — use .edges-settings or appearance export')
}

/** Rinkside boot — `.edges-settings` or single appearance JSON. */
export function importRinksideAppearanceFile(json: string): void {
  const kind = parseAppearanceOrSettingsJson(json)
  if (kind === 'appearance') {
    const bundle = importThemeBundle(json)
    setStudioThemePrefs(structuredClone(bundle.prefs))
    return
  }
  importCoachSettingsForRinkside(json)
}
