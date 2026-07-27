/** @commercial Rinkside surface — see app/rinkside/README.md */

import {
  CoachSettingsFileError,
  importRinksideAppearanceFile,
} from '../lib/preferences/coachSettings'
import { loadStudioConfig } from '../lib/studio/studioConfig'
import { initUiScaleFromPrefs } from '../lib/studio/uiScalePrefs'

export const RINKSIDE_APPEARANCE_IMPORTED_KEY = 'edges.rinkside.appearanceImported.v1'

export function hasImportedCoachAppearance(): boolean {
  try {
    return localStorage.getItem(RINKSIDE_APPEARANCE_IMPORTED_KEY) === '1'
  } catch {
    return false
  }
}

function markAppearanceImported(): void {
  try {
    localStorage.setItem(RINKSIDE_APPEARANCE_IMPORTED_KEY, '1')
  } catch {
    /* ignore */
  }
}

export async function importCoachAppearanceFile(file: File): Promise<void> {
  const json = await file.text()
  try {
    importRinksideAppearanceFile(json)
    initUiScaleFromPrefs(loadStudioConfig().uiScale ?? 'default')
    markAppearanceImported()
  } catch (err) {
    if (err instanceof CoachSettingsFileError) throw err
    throw new CoachSettingsFileError(
      err instanceof Error ? err.message : 'Failed to import appearance',
    )
  }
}
