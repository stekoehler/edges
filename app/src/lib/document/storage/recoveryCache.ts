/**
 * IndexedDB recovery cache — multi-program workspace + per-documentId version history.
 * Not the source of truth; durable files are (storage keystone).
 */

import type { Annotation, ProgramDocument } from '../../types'
import { normalizeLoadedProgram } from '../../package/normalizeProgram'
import { resetProgramHistory } from '../../studio/programHistory'
import { DEFAULT_PACK_POLICY, type PackPolicy } from './packPolicy'
import { syncLegacyAutosaveStores } from './durability'

const DB_NAME = 'edges-studio'
const DB_VERSION = 5
const LEGACY_WORKSPACE_KEY = 'current'
const AUDIO_STORE = 'audio'
const MAX_VERSIONS_PER_DOC = 80

export const WORKING_DEBOUNCE_MS = 400
export const VERSION_DEBOUNCE_MS = 2000

export interface WorkspaceSnapshot {
  program: ProgramDocument
  audio?: ArrayBuffer
  audioMime?: string
  savedAt: number
  sourceLabel?: string
  documentId: string
  dirty?: boolean
  lastFileSaveAt?: number
  packPolicy?: PackPolicy
  /** Notes Rinkside added to this row that no Studio tab has taken over yet. */
  unclaimedNoteIds?: string[]
}

export interface RecoveryProgramSummary {
  documentId: string
  title?: string
  savedAt: number
  dirty: boolean
  sourceLabel?: string
}

export interface ProgramVersionEntry {
  id: number
  documentId: string
  savedAt: number
  label: string
  title?: string
}

interface VersionRecord {
  id?: number
  documentId: string
  program: ProgramDocument
  savedAt: number
  label: string
  title?: string
}

/** No callback ever fires if a stale connection (another tab, an old version) wedges the
 * queue — bound the wait so a first-time load can't hang on "Loading programs…" forever. */
const OPEN_DB_TIMEOUT_MS = 8000

let dbPromise: Promise<IDBDatabase> | null = null
let workingTimer: ReturnType<typeof setTimeout> | null = null
let versionTimer: ReturnType<typeof setTimeout> | null = null
let pendingWorkspace: (WorkspaceSnapshot & { gen: number }) | null = null
let pendingVersion: { program: ProgramDocument; label: string } | null = null
let pendingAudioByGen = new Map<number, Promise<ArrayBuffer | undefined>>()
let workspaceGen = 0
const lastVersionHashByDoc = new Map<string, string>()
let activeDocumentId: string | null = null

export function getActiveDocumentId(): string | null {
  return activeDocumentId
}

export function setActiveDocumentId(documentId: string | null): void {
  activeDocumentId = documentId
}

export function ensureProgramDocumentId(program: ProgramDocument): string {
  return normalizeLoadedProgram(program).program.documentId!
}

/** Pure helper — tested without IDB */
export function resolveDocumentIdForVersions(
  record: Pick<VersionRecord, 'documentId'> | undefined,
  fallbackDocumentId: string,
): string {
  const id = record?.documentId?.trim()
  return id || fallbackDocumentId
}

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      let settled = false
      const timeoutId = setTimeout(() => {
        if (settled) return
        settled = true
        dbPromise = null // allow a later call to retry rather than staying wedged all session
        reject(new Error('IndexedDB open timed out — another tab may be holding a stale connection'))
      }, OPEN_DB_TIMEOUT_MS)

      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onblocked = () => {
        // An older connection (this tab or another) hasn't closed yet — the timeout above
        // is the actual failover; this just makes the cause visible if someone's watching.
        console.warn('[edges] IndexedDB open blocked by an existing connection')
      }
      req.onupgradeneeded = (event) => {
        const db = req.result
        const tx = req.transaction!
        if (!db.objectStoreNames.contains('workspace')) {
          db.createObjectStore('workspace')
        }
        if (!db.objectStoreNames.contains('versions')) {
          const store = db.createObjectStore('versions', { keyPath: 'id', autoIncrement: true })
          store.createIndex('savedAt', 'savedAt')
          store.createIndex('documentId', 'documentId')
        } else if (event.oldVersion < 3) {
          const store = tx.objectStore('versions')
          if (!store.indexNames.contains('documentId')) {
            store.createIndex('documentId', 'documentId')
          }
        }
        if (!db.objectStoreNames.contains(AUDIO_STORE)) {
          db.createObjectStore(AUDIO_STORE, { keyPath: 'audioRef' })
        }
        if (!db.objectStoreNames.contains('fileBindings')) {
          db.createObjectStore('fileBindings')
        }
        if (!db.objectStoreNames.contains('lastKnownGood')) {
          db.createObjectStore('lastKnownGood')
        }
        if (!db.objectStoreNames.contains('libraryRecents')) {
          db.createObjectStore('libraryRecents', { keyPath: 'documentId' })
        }
        if (!db.objectStoreNames.contains('vaultBinding')) {
          db.createObjectStore('vaultBinding')
        }
        if (!db.objectStoreNames.contains('incoming')) {
          db.createObjectStore('incoming')
        }

        if (event.oldVersion > 0 && event.oldVersion < 3) {
          migrateWorkspaceV2ToV3(tx)
          migrateVersionsV2ToV3(tx)
        }
      }
      req.onsuccess = () => {
        if (settled) return
        settled = true
        clearTimeout(timeoutId)
        const db = req.result
        // A newer connection (another tab, a deploy bumping DB_VERSION) wants in — close so
        // it isn't blocked by us, and drop the cache so the next call here reopens fresh.
        db.onversionchange = () => {
          db.close()
          dbPromise = null
        }
        resolve(db)
      }
      req.onerror = () => {
        if (settled) return
        settled = true
        clearTimeout(timeoutId)
        dbPromise = null
        reject(req.error ?? new Error('IndexedDB open failed'))
      }
    })
  }
  return dbPromise
}

/** Shared IndexedDB — library + recovery + bindings. */
export function openEdgesStudioDb(): Promise<IDBDatabase> {
  return openDb()
}

function migrateWorkspaceV2ToV3(tx: IDBTransaction): void {
  const store = tx.objectStore('workspace')
  const getReq = store.get(LEGACY_WORKSPACE_KEY)
  getReq.onsuccess = () => {
    const legacy = getReq.result as WorkspaceSnapshot | undefined
    if (!legacy?.program) return
    const program = normalizeLoadedProgram(legacy.program).program
    const documentId = program.documentId!
    const row: WorkspaceSnapshot = {
      ...legacy,
      program,
      documentId,
      dirty: true,
      packPolicy: legacy.packPolicy ?? DEFAULT_PACK_POLICY,
    }
    store.put(row, documentId)
    store.delete(LEGACY_WORKSPACE_KEY)
  }
}

function migrateVersionsV2ToV3(tx: IDBTransaction): void {
  const wsStore = tx.objectStore('workspace')
  const verStore = tx.objectStore('versions')
  const wsGet = wsStore.getAll()
  wsGet.onsuccess = () => {
    const workspaces = (wsGet.result as WorkspaceSnapshot[]) ?? []
    const fallbackId =
      workspaces.find((w) => w.documentId)?.documentId ??
      workspaces[0]?.program?.documentId ??
      'migrated-unknown'

    const verGet = verStore.getAll()
    verGet.onsuccess = () => {
      const rows = (verGet.result as VersionRecord[]) ?? []
      for (const row of rows) {
        if (row.documentId?.trim()) continue
        row.documentId = fallbackId
        if (row.id != null) verStore.put(row)
      }
    }
  }
}

function docHash(doc: ProgramDocument): string {
  return JSON.stringify(doc)
}

function withStore<T>(_mode: IDBTransactionMode, fn: (db: IDBDatabase) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const req = fn(db)
        req.onsuccess = () => resolve(req.result as T)
        req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'))
      }),
  )
}

/**
 * Read a workspace row and write its replacement in one transaction, so nothing another tab writes
 * in between can be lost. Return null to leave the row alone.
 */
async function updateWorkspaceRow(
  documentId: string,
  change: (existing: WorkspaceSnapshot | undefined) => WorkspaceSnapshot | null,
): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite')
    const store = tx.objectStore('workspace')
    const read = store.get(documentId)
    read.onsuccess = () => {
      const next = change(read.result as WorkspaceSnapshot | undefined)
      if (next) store.put(next, documentId)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB request failed'))
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB write aborted'))
  })
}

type NotesListener = (documentId: string, notes: Annotation[]) => void
let notesListener: NotesListener | null = null

/** Told when an autosave finds notes in storage that this tab's copy of the program lacks. */
export function onNotesFromOtherTab(listener: NotesListener): void {
  notesListener = listener
}

/** Autosave this tab's copy, keeping notes another tab has added to the stored one meanwhile. */
async function writeWorkspace(snapshot: WorkspaceSnapshot): Promise<void> {
  let foreign: Annotation[] = []
  await updateWorkspaceRow(snapshot.documentId, (existing) => {
    const own = snapshot.program.annotations ?? []
    const ownIds = new Set(own.map((a) => a.id))
    const unclaimed = new Set(existing?.unclaimedNoteIds ?? [])
    foreign = (existing?.program.annotations ?? []).filter(
      (a) => unclaimed.has(a.id) && !ownIds.has(a.id),
    )
    if (!foreign.length) return snapshot
    return { ...snapshot, program: { ...snapshot.program, annotations: [...own, ...foreign] } }
  })
  if (foreign.length) notesListener?.(snapshot.documentId, foreign)
}

let testVersionWriteFailures = 0

/** Test-only — makes the next N appendVersionRecord calls throw, to exercise failure/retry paths. */
export function _setTestVersionWriteFailures(count: number): void {
  testVersionWriteFailures = count
}

let testWorkspaceSyncFailures = 0

/** Test-only — makes the next N markWorkspaceFileSynced calls throw. */
export function _setTestWorkspaceSyncFailures(count: number): void {
  testWorkspaceSyncFailures = count
}

async function appendVersionRecord(program: ProgramDocument, label: string): Promise<void> {
  if (testVersionWriteFailures > 0) {
    testVersionWriteFailures--
    throw new Error('[test] injected version write failure')
  }
  const documentId = ensureProgramDocumentId(program)
  const hash = docHash(program)
  if (hash === lastVersionHashByDoc.get(documentId)) return

  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('versions', 'readwrite')
    const store = tx.objectStore('versions')
    store.add({
      documentId,
      program: structuredClone(program),
      savedAt: Date.now(),
      label,
      title: program.meta?.title,
    })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('version write failed'))
  })
  lastVersionHashByDoc.set(documentId, hash)

  const all = await listVersionRecords(documentId)
  if (all.length > MAX_VERSIONS_PER_DOC) {
    const drop = all.length - MAX_VERSIONS_PER_DOC
    const db2 = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db2.transaction('versions', 'readwrite')
      const store = tx.objectStore('versions')
      for (let i = all.length - drop; i < all.length; i++) {
        if (all[i].id != null) store.delete(all[i].id!)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('version prune failed'))
    })
  }
}

async function listVersionRecords(documentId: string): Promise<VersionRecord[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('versions', 'readonly')
    const store = tx.objectStore('versions')
    const index = store.indexNames.contains('documentId') ? store.index('documentId') : null
    const req = index ? index.getAll(documentId) : store.getAll()
    req.onsuccess = () => {
      const rows = (req.result as VersionRecord[])
        .filter((r) => !documentId || r.documentId === documentId)
        .sort((a, b) => b.savedAt - a.savedAt)
      resolve(rows)
    }
    req.onerror = () => reject(req.error ?? new Error('version list failed'))
  })
}

async function flushWorking(): Promise<void> {
  const pending = pendingWorkspace
  if (!pending) return

  const { gen, ...snap } = pending
  syncLegacyAutosaveStores('cache_saving', null)

  const audioPromise = pendingAudioByGen.get(gen)
  if (audioPromise) {
    try {
      const buf = await audioPromise
      if (buf) snap.audio = buf
    } catch {
      /* proceed without audio */
    }
    pendingAudioByGen.delete(gen)
  }

  try {
    await writeWorkspace({ ...snap, dirty: true })
    const audioRef = snap.program.music?.audioRef
    if (audioRef && snap.audio) {
      const mime = snap.audioMime ?? 'audio/wav'
      await cacheAudioBlob(audioRef, new Blob([snap.audio], { type: mime }), mime, snap.sourceLabel)
    }
    if (pendingWorkspace?.gen === gen) pendingWorkspace = null
    syncLegacyAutosaveStores('cache_saved', snap.savedAt)
  } catch {
    syncLegacyAutosaveStores('cache_error', null)
  }
}

async function flushVersion(): Promise<void> {
  const snap = pendingVersion
  pendingVersion = null
  if (!snap) return
  try {
    await appendVersionRecord(snap.program, snap.label)
  } catch (err) {
    // Re-queuing without restarting the timer left this stuck forever unless another edit
    // happened to call scheduleVersionAutosave again — the retry never actually fired.
    console.error('[ERROR]: version checkpoint write failed, retrying on next tick', err)
    pendingVersion = snap
    if (versionTimer) clearTimeout(versionTimer)
    versionTimer = setTimeout(() => {
      versionTimer = null
      void flushVersion()
    }, VERSION_DEBOUNCE_MS)
  }
}

export function scheduleWorkingAutosave(
  program: ProgramDocument,
  options?: { audio?: Blob | null; sourceLabel?: string; audioMime?: string },
) {
  const documentId = ensureProgramDocumentId(program)
  activeDocumentId = documentId
  const gen = ++workspaceGen
  pendingWorkspace = {
    program: structuredClone(program),
    savedAt: Date.now(),
    sourceLabel: options?.sourceLabel ?? program.music?.sourceLabel ?? program.meta?.title,
    audioMime: options?.audioMime,
    documentId,
    dirty: true,
    packPolicy: DEFAULT_PACK_POLICY,
    gen,
  }

  if (options?.audio) {
    const audioPromise = options.audio
      .arrayBuffer()
      .then((buf) => buf as ArrayBuffer | undefined)
      .catch(() => undefined)
    pendingAudioByGen.set(gen, audioPromise)
    void audioPromise.then((buf) => {
      if (pendingWorkspace?.gen === gen && buf) pendingWorkspace.audio = buf
    })
  }

  if (workingTimer) clearTimeout(workingTimer)
  workingTimer = setTimeout(() => {
    workingTimer = null
    void flushWorking()
  }, WORKING_DEBOUNCE_MS)
}

/** Flush any debounced workspace autosave immediately (e.g. before tab hide). */
export async function flushPendingWorkspaceAutosave(): Promise<void> {
  if (workingTimer) {
    clearTimeout(workingTimer)
    workingTimer = null
  }
  await flushWorking()
}

export function scheduleVersionAutosave(program: ProgramDocument, label = 'Auto-save') {
  pendingVersion = { program: structuredClone(program), label }
  if (versionTimer) clearTimeout(versionTimer)
  versionTimer = setTimeout(() => {
    versionTimer = null
    void flushVersion()
  }, VERSION_DEBOUNCE_MS)
}

/**
 * Called right before the current document is replaced (open/sample/new/restore) — the
 * highest-stakes checkpoint, since there's no later tick to retry on. One bounded retry for a
 * transient IndexedDB failure; if that also fails, log loudly rather than lose it in silence —
 * the live document itself stays safe via the separate file write-through, but the version-
 * history entry for this exact moment is gone.
 */
export async function checkpointVersion(program: ProgramDocument, label: string) {
  if (versionTimer) {
    clearTimeout(versionTimer)
    versionTimer = null
  }
  pendingVersion = null
  try {
    await appendVersionRecord(program, label)
  } catch (err) {
    console.error(`[ERROR]: version checkpoint ("${label}") failed, retrying once`, err)
    try {
      await appendVersionRecord(program, label)
    } catch (retryErr) {
      console.error(`[ERROR]: version checkpoint ("${label}") retry also failed — entry lost`, retryErr)
    }
  }
}

async function writeWorkspaceRow(documentId: string, patch: Partial<WorkspaceSnapshot>): Promise<void> {
  await updateWorkspaceRow(documentId, (existing) => (existing ? { ...existing, ...patch } : null))
}

/** Called after durable file write succeeds. */
export async function markWorkspaceFileSynced(
  documentId: string,
  lastFileSaveAt: number,
): Promise<void> {
  if (testWorkspaceSyncFailures > 0) {
    testWorkspaceSyncFailures--
    throw new Error('[test] injected workspace sync failure')
  }
  await writeWorkspaceRow(documentId, { dirty: false, lastFileSaveAt })
}

/**
 * Append one annotation directly into IndexedDB, merged against whatever is currently
 * persisted there rather than the caller's in-memory copy (Rinkside boards notes, RS-6).
 *
 * Rinkside can't safely echo its whole in-memory document back into storage — a second
 * device open on the same document could clobber a newer Studio save with a stale
 * snapshot, which is exactly why Rinkside's generic autosave wiring was removed. Appending
 * a single item on top of a *fresh read*, in one transaction, is narrow enough to be safe.
 * The id is also listed in `unclaimedNoteIds`: a Studio tab open on the same program has never
 * heard of the note, and its next autosave would otherwise write the program back without it.
 * Falls back to `fallbackProgram` (the caller's in-memory copy) only
 * when no workspace row exists yet for this document — nothing fresher to prefer.
 *
 * This durably saves the note on *this* device only; it does not reach a bound file (no
 * FSAA handle on iOS, Rinkside's primary target) or a different device's storage. Getting a
 * note from Rinkside to a separate Studio machine is still a file-handoff problem, same as
 * the rest of the product.
 */
export async function appendAnnotationToWorkspace(
  documentId: string,
  annotation: Annotation,
  fallbackProgram: ProgramDocument,
): Promise<void> {
  await updateWorkspaceRow(documentId, (existing) => {
    const base = existing?.program ?? fallbackProgram
    const merged: ProgramDocument = {
      ...base,
      annotations: [...(base.annotations ?? []), annotation],
    }
    return {
      program: merged,
      savedAt: Date.now(),
      documentId,
      dirty: true,
      sourceLabel: existing?.sourceLabel ?? merged.music?.sourceLabel ?? merged.meta?.title,
      audio: existing?.audio,
      audioMime: existing?.audioMime,
      lastFileSaveAt: existing?.lastFileSaveAt,
      packPolicy: existing?.packPolicy ?? DEFAULT_PACK_POLICY,
      unclaimedNoteIds: [...(existing?.unclaimedNoteIds ?? []), annotation.id],
    }
  })
}

export async function loadWorkspaceSnapshot(documentId?: string): Promise<WorkspaceSnapshot | null> {
  try {
    const id = documentId ?? activeDocumentId
    if (id) {
      const row = await withStore<WorkspaceSnapshot | undefined>('readonly', (db) =>
        db.transaction('workspace', 'readonly').objectStore('workspace').get(id),
      )
      return row ?? null
    }
    const all = await listRecoveryPrograms()
    if (!all.length) return null
    const newest = all[0]
    return loadWorkspaceSnapshot(newest.documentId)
  } catch {
    return null
  }
}

export async function listRecoveryPrograms(): Promise<RecoveryProgramSummary[]> {
  try {
    const rows = await withStore<WorkspaceSnapshot[]>('readonly', (db) =>
      db.transaction('workspace', 'readonly').objectStore('workspace').getAll(),
    )
    return rows
      .filter((r) => r?.program && r.documentId)
      .map((r) => ({
        documentId: r.documentId,
        title: r.program.meta?.title,
        savedAt: r.savedAt,
        dirty: r.dirty ?? true,
        sourceLabel: r.sourceLabel,
      }))
      .sort((a, b) => b.savedAt - a.savedAt)
  } catch {
    return []
  }
}

export async function listProgramVersions(documentId?: string): Promise<ProgramVersionEntry[]> {
  const docId = documentId ?? activeDocumentId
  if (!docId) return []
  try {
    const rows = await listVersionRecords(docId)
    return rows
      .filter((r) => r.id != null)
      .map((r) => ({
        id: r.id!,
        documentId: r.documentId,
        savedAt: r.savedAt,
        label: r.label,
        title: r.title ?? r.program.meta?.title,
      }))
  } catch {
    return []
  }
}

export async function loadProgramVersion(
  id: number,
  documentId?: string,
): Promise<ProgramDocument | null> {
  const docId = documentId ?? activeDocumentId
  try {
    const row = await withStore<VersionRecord | undefined>('readonly', (db) =>
      db.transaction('versions', 'readonly').objectStore('versions').get(id),
    )
    if (!row?.program) return null
    if (docId && row.documentId !== docId) return null
    return row.program
  } catch {
    return null
  }
}

/** Drop version snapshots — scoped per documentId when provided. */
export async function discardProgramRecovery(documentId?: string): Promise<void> {
  if (versionTimer) {
    clearTimeout(versionTimer)
    versionTimer = null
  }
  pendingVersion = null
  const docId = documentId ?? activeDocumentId
  if (docId) lastVersionHashByDoc.delete(docId)
  // Only clear the undo/redo stack when the document being discarded is the one actually open —
  // this is called for library rows too (remove-from-library), which aren't necessarily the
  // active document. Undo/redo has no documentId scoping of its own; wiping it for an unrelated
  // document would silently erase the live editor's history.
  if (!documentId || documentId === activeDocumentId) resetProgramHistory()
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['versions', 'workspace'], 'readwrite')
      const verStore = tx.objectStore('versions')
      if (docId) {
        const index = verStore.indexNames.contains('documentId')
          ? verStore.index('documentId')
          : null
        if (index) {
          const req = index.getAll(docId)
          req.onsuccess = () => {
            for (const row of req.result as VersionRecord[]) {
              if (row.id != null) verStore.delete(row.id)
            }
          }
        }
        tx.objectStore('workspace').delete(docId)
      } else {
        verStore.clear()
        tx.objectStore('workspace').clear()
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('version purge failed'))
    })
  } catch {
    /* best-effort */
  }
}

export function formatVersionWhen(savedAt: number): string {
  const delta = Date.now() - savedAt
  if (delta < 45_000) return 'Just now'
  if (delta < 3_600_000) {
    const m = Math.max(1, Math.round(delta / 60_000))
    return `${m} min ago`
  }
  if (delta < 86_400_000) {
    const h = Math.round(delta / 3_600_000)
    return `${h} hr ago`
  }
  return new Date(savedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function initDocumentAutosave(
  program: { subscribe: (fn: (v: ProgramDocument | null) => void) => () => void },
  getAudio: () => Blob | null,
  getSourceLabel: () => string | undefined,
  getAudioMime: () => string | undefined,
) {
  return program.subscribe((doc) => {
    if (!doc) {
      activeDocumentId = null
      return
    }
    scheduleWorkingAutosave(doc, {
      audio: getAudio(),
      sourceLabel: getSourceLabel(),
      audioMime: getAudioMime(),
    })
    scheduleVersionAutosave(doc)
  })
}

interface AudioCacheRecord {
  audioRef: string
  mime: string
  sourceLabel?: string
  savedAt: number
  blob: Blob
}

export async function cacheAudioBlob(
  audioRef: string,
  blob: Blob,
  mime: string,
  sourceLabel?: string,
): Promise<void> {
  if (!audioRef) return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite')
    const record: AudioCacheRecord = {
      audioRef,
      mime,
      sourceLabel,
      savedAt: Date.now(),
      blob,
    }
    tx.objectStore(AUDIO_STORE).put(record)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('audio cache write failed'))
  })
}

export async function loadCachedAudio(audioRef: string): Promise<Blob | null> {
  if (!audioRef) return null
  try {
    const db = await openDb()
    const row = await new Promise<AudioCacheRecord | undefined>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE, 'readonly')
      const req = tx.objectStore(AUDIO_STORE).get(audioRef)
      req.onsuccess = () => resolve(req.result as AudioCacheRecord | undefined)
      req.onerror = () => reject(req.error ?? new Error('audio cache read failed'))
    })
    return row?.blob ?? null
  } catch {
    return null
  }
}

/** Test-only — reset module state between scripted runs */
export function _resetRecoveryCacheForTests(): void {
  dbPromise = null
  workingTimer = null
  versionTimer = null
  pendingWorkspace = null
  pendingVersion = null
  pendingAudioByGen.clear()
  workspaceGen = 0
  lastVersionHashByDoc.clear()
  activeDocumentId = null
  testVersionWriteFailures = 0
  testWorkspaceSyncFailures = 0
}
