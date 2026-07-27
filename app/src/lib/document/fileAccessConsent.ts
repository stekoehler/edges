/**
 * File write consent — bind FSAA handle only after explicit in-app approval.
 */

import { get } from 'svelte/store'
import { program } from './core'
import { documentStorage } from './storage/browser'
import { queryFilePermission, requestFilePermission } from './storage/nativeFile'
import type { PackPolicy } from './storage/packPolicy'
import { DEFAULT_PACK_POLICY } from './storage/packPolicy'
import { syncDurabilityFromStorageError, syncLegacyAutosaveStores } from './storage/durability'

const DISMISSED_OPEN_CONSENT_KEY = 'edges.fileConsent.openDismissed.v1'

export function loadDismissedOpenConsentIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_OPEN_CONSENT_KEY)
    if (raw) return new Set(JSON.parse(raw) as string[])
  } catch {
    /* ignore */
  }
  return new Set()
}

export function persistDismissedOpenConsent(documentId: string): void {
  const ids = loadDismissedOpenConsentIds()
  ids.add(documentId)
  try {
    localStorage.setItem(DISMISSED_OPEN_CONSENT_KEY, JSON.stringify([...ids]))
  } catch {
    /* ignore */
  }
}

export function clearDismissedOpenConsent(documentId: string): void {
  const ids = loadDismissedOpenConsentIds()
  if (!ids.delete(documentId)) return
  try {
    localStorage.setItem(DISMISSED_OPEN_CONSENT_KEY, JSON.stringify([...ids]))
  } catch {
    /* ignore */
  }
}

export interface FileWriteConsent {
  documentId: string
  handle?: FileSystemFileHandle
  fileName: string
  packPolicy: PackPolicy
  mode: 'open' | 'reauthorize' | 'relocate'
}

export function consentForOpenedHandle(
  documentId: string,
  handle: FileSystemFileHandle,
  packPolicy: PackPolicy,
): FileWriteConsent {
  return {
    documentId,
    handle,
    fileName: handle.name,
    packPolicy,
    mode: 'open',
  }
}

/** Skip the open consent when already linked + authorized, or user opted out of file saving. */
export async function consentForOpenedHandleIfNeeded(
  documentId: string,
  handle: FileSystemFileHandle,
  packPolicy: PackPolicy,
  options?: { dismissedOpenConsent?: Set<string> },
): Promise<FileWriteConsent | null> {
  if (!documentStorage.fsaaAvailable()) return null

  const dismissed = options?.dismissedOpenConsent ?? loadDismissedOpenConsentIds()
  if (dismissed.has(documentId)) return null

  const permission = await queryFilePermission(handle, 'readwrite')
  const binding = await documentStorage.getFileBinding(documentId)
  const sameHandle = binding?.handle === handle

  if (sameHandle && permission === 'granted') {
    await documentStorage.bindFile(documentId, handle, packPolicy)
    return null
  }

  if (permission === 'granted') {
    await documentStorage.bindFile(documentId, handle, packPolicy)
    return null
  }

  if (sameHandle) {
    return {
      documentId,
      handle,
      fileName: binding?.displayName || handle.name,
      packPolicy: binding?.packPolicy ?? packPolicy,
      mode: 'reauthorize',
    }
  }

  return consentForOpenedHandle(documentId, handle, packPolicy)
}

/** True when a bound file exists but write permission is not granted. */
export async function fileWriteConsentIfNeeded(
  documentId: string,
): Promise<FileWriteConsent | null> {
  if (!documentStorage.fsaaAvailable()) return null
  const binding = await documentStorage.getFileBinding(documentId)
  if (!binding) return null
  const permission = await queryFilePermission(binding.handle, 'readwrite')
  if (permission === 'granted') return null
  return {
    documentId,
    handle: binding.handle,
    fileName: binding.displayName || binding.handle.name,
    packPolicy: binding.packPolicy,
    mode: 'reauthorize',
  }
}

export async function grantFileWriteConsent(consent: FileWriteConsent): Promise<boolean> {
  if (!consent.handle) return false
  const granted = await requestFilePermission(consent.handle, 'readwrite')
  if (!granted) {
    syncLegacyAutosaveStores('file_permission_needed', null)
    return false
  }

  await documentStorage.bindFile(consent.documentId, consent.handle, consent.packPolicy)
  clearDismissedOpenConsent(consent.documentId)

  // Let Chrome's permission UI fully dismiss before touching the file handle.
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve())
  })

  const doc = get(program)
  if (doc?.documentId === consent.documentId) {
    try {
      await documentStorage.writeProgramToBoundFile(doc, {})
    } catch (err) {
      syncDurabilityFromStorageError(err)
      return false
    }
  }
  return true
}

export function skipFileWriteConsent(mode: FileWriteConsent['mode'] = 'open'): void {
  if (mode === 'relocate') {
    syncLegacyAutosaveStores('file_missing', null)
  } else if (mode === 'reauthorize') {
    syncLegacyAutosaveStores('file_permission_needed', null)
  } else {
    syncLegacyAutosaveStores('file_unsaved', null)
  }
}

export function relocatePrompt(
  documentId: string,
  fileName: string,
  packPolicy: PackPolicy = DEFAULT_PACK_POLICY,
): FileWriteConsent {
  return {
    documentId,
    fileName,
    packPolicy,
    mode: 'relocate',
  }
}

/** Re-pick a moved or deleted file and resume write-through. */
export async function relocateBoundFile(
  documentId: string,
  packPolicy: PackPolicy,
): Promise<boolean> {
  const handle = await documentStorage.pickOpenFileHandle()
  if (!handle) return false

  const granted = await requestFilePermission(handle, 'readwrite')
  if (!granted) {
    syncLegacyAutosaveStores('file_permission_needed', null)
    return false
  }

  await documentStorage.bindFile(documentId, handle, packPolicy)

  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve())
  })

  const doc = get(program)
  if (doc?.documentId === documentId) {
    try {
      await documentStorage.writeProgramToBoundFile(doc, {})
    } catch (err) {
      syncDurabilityFromStorageError(err)
      return false
    }
  }
  return true
}

export async function relocatePromptIfBound(documentId: string): Promise<FileWriteConsent | null> {
  if (!documentStorage.fsaaAvailable()) return null
  const binding = await documentStorage.getFileBinding(documentId)
  if (!binding) return null
  return relocatePrompt(documentId, binding.displayName || binding.handle.name, binding.packPolicy)
}
