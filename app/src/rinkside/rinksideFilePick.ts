/** @commercial Rinkside — iOS-safe file picker accept + post-selection validation. */

/**
 * iOS does not recognize custom extensions in `accept` — if any listed extension is
 * unknown, matching files can be greyed out. Use MIME types only; validate after pick.
 */
export const RINKSIDE_PROGRAM_FILE_ACCEPT = 'application/zip,application/octet-stream'

/** Coach display settings export (JSON). */
export const RINKSIDE_APPEARANCE_FILE_ACCEPT =
  'application/json,text/plain,application/octet-stream'

export function validateProgramFile(file: File): string | null {
  if (file.name.toLowerCase().endsWith('.edges')) return null
  return 'Please choose a .edges program file.'
}

export function validateAppearanceFile(file: File): string | null {
  const name = file.name.toLowerCase()
  if (name.endsWith('.json') || name.endsWith('.edges-settings')) return null
  if (file.type === 'application/json' || file.type === 'text/plain') return null
  return 'Please choose a display settings file (.json).'
}
