/**
 * Recents index — convenience cache reconciled against vault; never authoritative.
 */

import { openEdgesStudioDb } from '../storage/recoveryCache'
import { includeInLibrary } from './libraryExclusions'
import type { LibraryProgramRef, RecentRecord } from './types'

const STORE = 'libraryRecents'
const MAX_RECENTS = 50

let _testRecents: Map<string, RecentRecord> | null = null

export function _setTestRecentsStore(store: Map<string, RecentRecord> | null): void {
  _testRecents = store
}

export async function loadRecentRecords(): Promise<RecentRecord[]> {
  if (_testRecents) {
    return [..._testRecents.values()].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
  }
  const db = await openEdgesStudioDb()
  const rows = await new Promise<RecentRecord[]>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).getAll()
    req.onsuccess = () => {
      const raw = (req.result as RecentRecord[]) ?? []
      resolve(raw.map((r) => persistRecentRecord(r)))
    }
    req.onerror = () => reject(req.error ?? new Error('library recents read failed'))
  })
  return rows.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
}

/** IndexedDB-safe row — only structured-cloneable metadata (handles live in fileBindings). */
export function persistRecentRecord(record: RecentRecord): RecentRecord {
  const raw = record as RecentRecord & Record<string, unknown>
  const row: RecentRecord = {
    documentId: String(raw.documentId),
    displayName: String(raw.displayName),
    title: typeof raw.title === 'string' ? raw.title : undefined,
    skater: typeof raw.skater === 'string' ? raw.skater : undefined,
    season: typeof raw.season === 'string' ? raw.season : undefined,
    lastOpenedAt: Number(raw.lastOpenedAt) || Date.now(),
    lastModifiedAt:
      typeof raw.lastModifiedAt === 'number' ? raw.lastModifiedAt : undefined,
    source: raw.source === 'vault' || raw.source === 'recovery' ? raw.source : 'opened',
  }
  return JSON.parse(JSON.stringify(row)) as RecentRecord
}

export async function recordProgramOpened(record: RecentRecord): Promise<void> {
  // Deliberately reopening a previously-removed program un-hides it — "remove from library"
  // shouldn't mean "hidden forever" once the coach has explicitly gone back to it.
  includeInLibrary(record.documentId)
  const row = persistRecentRecord(record)
  if (_testRecents) {
    _testRecents.set(row.documentId, row)
    return
  }
  try {
    const db = await openEdgesStudioDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(row)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('library recents write failed'))
    })
    await trimRecents()
  } catch (err) {
    console.warn('[edges] library recents write failed:', err)
  }
}

export async function removeRecent(documentId: string): Promise<void> {
  if (_testRecents) {
    _testRecents.delete(documentId)
    return
  }
  const db = await openEdgesStudioDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(documentId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('library recents delete failed'))
  })
}

async function trimRecents(): Promise<void> {
  const rows = await loadRecentRecords()
  if (rows.length <= MAX_RECENTS) return
  const drop = rows.slice(MAX_RECENTS)
  for (const row of drop) {
    await removeRecent(row.documentId)
  }
}

export function mergeLibraryEntries(
  vaultRows: LibraryProgramRef[],
  recents: RecentRecord[],
): LibraryProgramRef[] {
  const byId = new Map<string, LibraryProgramRef>()

  for (const v of vaultRows) {
    byId.set(v.documentId, { ...v })
  }

  for (const r of recents) {
    const existing = byId.get(r.documentId)
    if (existing) {
      byId.set(r.documentId, {
        ...existing,
        lastOpenedAt: Math.max(existing.lastOpenedAt, r.lastOpenedAt),
        source: existing.source === 'vault' ? 'vault' : r.source,
      })
    } else {
      byId.set(r.documentId, {
        documentId: r.documentId,
        displayName: r.displayName,
        title: r.title,
        skater: r.skater,
        season: r.season,
        lastOpenedAt: r.lastOpenedAt,
        lastModifiedAt: r.lastModifiedAt,
        source: r.source,
      })
    }
  }

  return [...byId.values()].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
}

export function groupBySkater(rows: LibraryProgramRef[]): Map<string, LibraryProgramRef[]> {
  const groups = new Map<string, LibraryProgramRef[]>()
  for (const row of rows) {
    const key = row.skater?.trim() || ''
    const list = groups.get(key) ?? []
    list.push(row)
    groups.set(key, list)
  }
  for (const list of groups.values()) {
    list.sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
  }
  return groups
}
