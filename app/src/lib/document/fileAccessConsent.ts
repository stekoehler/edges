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
