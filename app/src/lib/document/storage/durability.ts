/** File vs recovery-cache durability — UI reads these; cache-only is never "Saved". */

import { writable } from 'svelte/store'
import { FileStorageError } from './nativeFile'

export type DurabilityState =
  | 'idle'
  | 'cache_saving'
  | 'cache_saved'
  | 'cache_error'
  | 'file_saving'
  | 'file_saved'
  | 'file_unsaved'
  | 'file_permission_needed'
  | 'file_missing'
  | 'file_error'

/** @deprecated Stage 4 — use durabilityStatus; shim until UI migration */
export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export const durabilityStatus = writable<DurabilityState>('idle')
export const durabilityAt = writable<number | null>(null)

/** Legacy shim — maps file_saved → saved; cache states never become saved */
export const autosaveStatus = writable<AutosaveStatus>('idle')
export const autosaveAt = writable<number | null>(null)

export function syncLegacyAutosaveStores(state: DurabilityState, at: number | null): void {
  durabilityStatus.set(state)
  durabilityAt.set(at)
  if (state === 'file_saving' || state === 'cache_saving') {
    autosaveStatus.set('saving')
  } else if (state === 'file_saved') {
    autosaveStatus.set('saved')
    autosaveAt.set(at)
  } else if (state === 'file_error' || state === 'cache_error') {
    autosaveStatus.set('error')
  } else {
    autosaveStatus.set('idle')
    if (state !== 'cache_saved') autosaveAt.set(at)
  }
}

export function syncDurabilityFromStorageError(err: unknown): void {
  if (err instanceof FileStorageError) {
    if (err.code === 'file_missing') {
      syncLegacyAutosaveStores('file_missing', null)
    } else if (err.code === 'permission_denied') {
      syncLegacyAutosaveStores('file_permission_needed', null)
    } else {
      syncLegacyAutosaveStores('file_error', null)
    }
    return
  }
  syncLegacyAutosaveStores('file_error', null)
}
