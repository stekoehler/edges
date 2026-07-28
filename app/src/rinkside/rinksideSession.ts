/** @commercial Rinkside session — recovery restore + playhead prefs for phone reload. */

import { get } from 'svelte/store'

import { seekTransport } from '../lib/document/domains/transportControl'
import { currentTime } from '../lib/document/domains/transportStore'
import { getLoadedAudioMime } from '../lib/document/domains/musicStore'
import { restoreFromRecovery } from '../lib/document/lifecycle'
import { program, loaded } from '../lib/document/subscribe'
import { documentStorage } from '../lib/document/storage/browser'
import { flushPendingWorkspaceAutosave } from '../lib/document/storage/recoveryCache'

export const RINKSIDE_SESSION_KEY = 'edges.rinkside.session.v1'

export interface RinksideSessionPrefs {
  documentId: string
  playheadSec: number
  savedAt: number
}

export function loadRinksideSessionPrefs(): RinksideSessionPrefs | null {
  try {
    const raw = localStorage.getItem(RINKSIDE_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<RinksideSessionPrefs>
    if (!parsed.documentId || typeof parsed.documentId !== 'string') return null
    return {
      documentId: parsed.documentId,
      playheadSec: typeof parsed.playheadSec === 'number' ? parsed.playheadSec : 0,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
    }
  } catch {
    return null
  }
}

export function saveRinksideSessionPrefs(prefs: RinksideSessionPrefs): void {
  try {
    localStorage.setItem(RINKSIDE_SESSION_KEY, JSON.stringify(prefs))
  } catch {
    /* quota / private mode */
  }
}

export function noteRinksideProgramOpened(documentId: string): void {
  const existing = loadRinksideSessionPrefs()
  saveRinksideSessionPrefs({
    documentId,
    playheadSec: existing?.documentId === documentId ? existing.playheadSec : 0,
    savedAt: Date.now(),
  })
}

export function snapshotRinksideSessionPlayhead(): void {
  const doc = get(program)
  if (!doc?.documentId) return
  saveRinksideSessionPrefs({
    documentId: doc.documentId,
    playheadSec: get(currentTime),
    savedAt: Date.now(),
  })
}

export async function persistRinksideSessionNow(): Promise<void> {
  snapshotRinksideSessionPlayhead()
  await flushPendingWorkspaceAutosave()
}

export async function restoreRinksideSessionOnBoot(): Promise<boolean> {
  if (get(program)) return true

  const prefs = loadRinksideSessionPrefs()
  if (!prefs?.documentId) return false

  const pkg = await restoreFromRecovery(prefs.documentId)
  if (!pkg) {
    const programs = await documentStorage.listRecoveryPrograms()
    const fallback = programs.find((row) => row.documentId === prefs.documentId) ?? programs[0]
    if (!fallback) return false
    const restored = await restoreFromRecovery(fallback.documentId)
    if (!restored) return false
    if (prefs.playheadSec > 0) seekTransport(prefs.playheadSec)
    noteRinksideProgramOpened(restored.program.documentId ?? fallback.documentId)
    return true
  }

  if (prefs.playheadSec > 0) seekTransport(prefs.playheadSec)
  noteRinksideProgramOpened(pkg.program.documentId ?? prefs.documentId)
  return true
}

export function initRinksideSessionPersistence(): () => void {
  const stopAutosave = documentStorage.initAutosave(
    program,
    () => get(loaded)?.audioBlob ?? null,
    () => get(program)?.music?.sourceLabel ?? get(program)?.meta?.title,
    () => getLoadedAudioMime(),
  )

  let playheadTimer: ReturnType<typeof setTimeout> | null = null
  const stopPlayhead = currentTime.subscribe(() => {
    if (!get(program)?.documentId) return
    if (playheadTimer) clearTimeout(playheadTimer)
    playheadTimer = setTimeout(() => snapshotRinksideSessionPlayhead(), 500)
  })

  function onVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      snapshotRinksideSessionPlayhead()
      void flushPendingWorkspaceAutosave()
    }
  }

  function onPageHide() {
    snapshotRinksideSessionPlayhead()
    void flushPendingWorkspaceAutosave()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', onPageHide)

  return () => {
    stopAutosave()
    stopPlayhead()
    if (playheadTimer) clearTimeout(playheadTimer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', onPageHide)
  }
}
