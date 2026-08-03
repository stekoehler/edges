/**
 * Coach-local record of which documentIds were in the bound vault folder as of the last
 * successful scan — lets `buildLibraryList` detect a program that has departed the vault
 * (renamed/moved/deleted outside the app) via `listVaultDepartedPrograms`, which needs a
 * *previous* scan to compare against. Mirrors the Set<documentId>-in-localStorage pattern
 * already used for excluded library rows (libraryExclusions.ts).
 */

const LAST_VAULT_IDS_KEY = 'edges.library.lastVaultIds.v1'

export function loadLastKnownVaultIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LAST_VAULT_IDS_KEY)
    if (raw) return new Set(JSON.parse(raw) as string[])
  } catch {
    /* ignore */
  }
  return new Set()
}

/** Only call after a scan that actually completed — never overwrite history with an empty
 *  set from a skipped/inaccessible scan, or the next real scan would look like a mass departure. */
export function saveLastKnownVaultIds(ids: Set<string>): void {
  try {
    localStorage.setItem(LAST_VAULT_IDS_KEY, JSON.stringify([...ids]))
  } catch {
    /* quota / private mode */
  }
}
