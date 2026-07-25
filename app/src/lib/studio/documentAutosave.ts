/** Live autosave + browsable version history (local IndexedDB). */

import { writable } from 'svelte/store'
import type { ProgramDocument } from '../types'
import { resetProgramHistory } from './programHistory'

const DB_NAME = 'edges-studio'
const DB_VERSION = 2
const WORKSPACE_KEY = 'current'
const AUDIO_STORE = 'audio'
const MAX_VERSIONS = 80
export const WORKING_DEBOUNCE_MS = 400
export const VERSION_DEBOUNCE_MS = 2000

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface WorkspaceSnapshot {
  program: ProgramDocument
  audio?: ArrayBuffer
  audioMime?: string
  savedAt: number
  sourceLabel?: string
}

export interface ProgramVersionEntry {
  id: number
  savedAt: number
  label: string
  title?: string
}

export const autosaveStatus = writable<AutosaveStatus>('idle')
export const autosaveAt = writable<number | null>(null)

let dbPromise: Promise<IDBDatabase> | null = null
let workingTimer: ReturnType<typeof setTimeout> | null = null
let versionTimer: ReturnType<typeof setTimeout> | null = null
let pendingWorkspace: (WorkspaceSnapshot & { gen: number }) | null = null
let pendingVersion: { program: ProgramDocument; label: string } | null = null
let pendingAudioByGen = new Map<number, Promise<ArrayBuffer | undefined>>()
let workspaceGen = 0
let lastVersionHash = ''

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains('workspace')) {
          db.createObjectStore('workspace')
        }
        if (!db.objectStoreNames.contains('versions')) {
          const store = db.createObjectStore('versions', { keyPath: 'id', autoIncrement: true })
          store.createIndex('savedAt', 'savedAt')
        }
        if (!db.objectStoreNames.contains(AUDIO_STORE)) {
          db.createObjectStore(AUDIO_STORE, { keyPath: 'audioRef' })
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'))
    })
  }
  return dbPromise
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

async function writeWorkspace(snapshot: WorkspaceSnapshot): Promise<void> {
  await withStore('readwrite', (db) =>
    db.transaction('workspace', 'readwrite').objectStore('workspace').put(snapshot, WORKSPACE_KEY),
  )
}

async function appendVersionRecord(program: ProgramDocument, label: string): Promise<void> {
  const hash = docHash(program)
  if (hash === lastVersionHash) return

  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('versions', 'readwrite')
    const store = tx.objectStore('versions')
    store.add({
      program: structuredClone(program),
      savedAt: Date.now(),
      label,
      title: program.meta?.title,
    })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('version write failed'))
  })
  lastVersionHash = hash

  const all = await listVersionRecords()
  if (all.length > MAX_VERSIONS) {
    const drop = all.length - MAX_VERSIONS
    const db2 = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db2.transaction('versions', 'readwrite')
      const store = tx.objectStore('versions')
      // `all` is newest-first — delete oldest entries at the tail.
      for (let i = all.length - drop; i < all.length; i++) store.delete(all[i].id)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('version prune failed'))
    })
  }
}

interface VersionRecord {
  id: number
  program: ProgramDocument
  savedAt: number
  label: string
  title?: string
}

async function listVersionRecords(): Promise<VersionRecord[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('versions', 'readonly')
    const store = tx.objectStore('versions')
    const req = store.getAll()
    req.onsuccess = () => {
      const rows = (req.result as VersionRecord[]).sort((a, b) => b.savedAt - a.savedAt)
      resolve(rows)
    }
    req.onerror = () => reject(req.error ?? new Error('version list failed'))
  })
}

async function flushWorking(): Promise<void> {
  const pending = pendingWorkspace
  if (!pending) return

  const { gen, ...snap } = pending
  autosaveStatus.set('saving')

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
    await writeWorkspace(snap)
    const audioRef = snap.program.music?.audioRef
    if (audioRef && snap.audio) {
      const mime = snap.audioMime ?? 'audio/wav'
      await cacheAudioBlob(audioRef, new Blob([snap.audio], { type: mime }), mime, snap.sourceLabel)
    }
    if (pendingWorkspace?.gen === gen) pendingWorkspace = null
    autosaveAt.set(snap.savedAt)
    autosaveStatus.set('saved')
  } catch {
    autosaveStatus.set('error')
    // Keep pending snapshot so the next edit or timer can retry.
  }
}

async function flushVersion(): Promise<void> {
  const snap = pendingVersion
  pendingVersion = null
  if (!snap) return
  try {
    await appendVersionRecord(snap.program, snap.label)
  } catch {
    pendingVersion = snap
  }
}

/** Debounced working copy — survives refresh / crash. */
export function scheduleWorkingAutosave(
  program: ProgramDocument,
  options?: { audio?: Blob | null; sourceLabel?: string; audioMime?: string },
) {
  const gen = ++workspaceGen
  pendingWorkspace = {
    program: structuredClone(program),
    savedAt: Date.now(),
    sourceLabel: options?.sourceLabel ?? program.music?.sourceLabel ?? program.meta?.title,
    audioMime: options?.audioMime,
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

/** Debounced timeline entry — Pages/Sheets-style restore points. */
export function scheduleVersionAutosave(program: ProgramDocument, label = 'Auto-save') {
  pendingVersion = { program: structuredClone(program), label }
  if (versionTimer) clearTimeout(versionTimer)
  versionTimer = setTimeout(() => {
    versionTimer = null
    void flushVersion()
  }, VERSION_DEBOUNCE_MS)
}

/** Immediate checkpoint (open file, restore, export). */
export async function checkpointVersion(program: ProgramDocument, label: string) {
  if (versionTimer) {
    clearTimeout(versionTimer)
    versionTimer = null
  }
  pendingVersion = null
  try {
    await appendVersionRecord(program, label)
  } catch {
    /* best-effort */
  }
}

export async function loadWorkspaceSnapshot(): Promise<WorkspaceSnapshot | null> {
  try {
    return await withStore('readonly', (db) =>
      db.transaction('workspace', 'readonly').objectStore('workspace').get(WORKSPACE_KEY),
    )
  } catch {
    return null
  }
}

export async function listProgramVersions(): Promise<ProgramVersionEntry[]> {
  try {
    const rows = await listVersionRecords()
    return rows.map((r) => ({
      id: r.id,
      savedAt: r.savedAt,
      label: r.label,
      title: r.title ?? r.program.meta?.title,
    }))
  } catch {
    return []
  }
}

export async function loadProgramVersion(id: number): Promise<ProgramDocument | null> {
  try {
    const row = await withStore<VersionRecord | undefined>('readonly', (db) =>
      db.transaction('versions', 'readonly').objectStore('versions').get(id),
    )
    return row?.program ?? null
  } catch {
    return null
  }
}

/** Drop undo stack and all browsable version snapshots on this device. */
export async function discardProgramRecovery(): Promise<void> {
  if (versionTimer) {
    clearTimeout(versionTimer)
    versionTimer = null
  }
  pendingVersion = null
  lastVersionHash = ''
  resetProgramHistory()
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('versions', 'readwrite')
      tx.objectStore('versions').clear()
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('version purge failed'))
    })
  } catch {
    /* best-effort — clear still applied */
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
    if (!doc) return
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

/** Cache music blob keyed by audioRef for reference-only .edges exports. */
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
