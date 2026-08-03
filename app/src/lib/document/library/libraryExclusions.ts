/**
 * Coach-local "removed from library" list — hides a documentId from the merged library list
 * without touching the underlying vault file or recovery cache row. Needed because a vault-backed
 * program's row would otherwise reappear on the very next scan: "Remove from library" cleared
 * recents/recovery/file-binding, but the file itself is still sitting in the bound vault folder,
 * so `scanVaultDirectory` just re-reads and re-adds it. Mirrors the Set<documentId>-in-localStorage
 * pattern already used for dismissed open-consent prompts (fileAccessConsent.ts).
 */

const EXCLUDED_KEY = 'edges.library.excludedIds.v1'

export function loadExcludedLibraryIds(): Set<string> {
  try {
    const raw = localStorage.getItem(EXCLUDED_KEY)
    if (raw) return new Set(JSON.parse(raw) as string[])
  } catch {
    /* ignore */
  }
  return new Set()
}

function persist(ids: Set<string>): void {
  try {
    localStorage.setItem(EXCLUDED_KEY, JSON.stringify([...ids]))
  } catch {
    /* quota / private mode */
  }
}

export function excludeFromLibrary(documentId: string): void {
  const ids = loadExcludedLibraryIds()
  ids.add(documentId)
  persist(ids)
}

/** Un-hide — called when a coach deliberately reopens a previously-removed program. */
export function includeInLibrary(documentId: string): void {
  const ids = loadExcludedLibraryIds()
  if (!ids.delete(documentId)) return
  persist(ids)
}
