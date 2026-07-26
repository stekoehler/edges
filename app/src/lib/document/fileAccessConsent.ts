/**
 * File write consent — bind FSAA handle only after explicit in-app approval.
 */

import { get } from 'svelte/store'
import { program } from './core'
import { documentStorage } from './storage/browser'
import { queryFilePermission, requestFilePermission } from './storage/nativeFile'
import type { PackPolicy } from './storage/packPolicy'
import { syncLegacyAutosaveStores } from './storage/durability'

export interface FileWriteConsent {
  documentId: string
  handle: FileSystemFileHandle
  fileName: string
  packPolicy: PackPolicy
  mode: 'open' | 'reauthorize'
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
    } catch {
      syncLegacyAutosaveStores('file_unsaved', null)
      return true
    }
  }
  return true
}

export function skipFileWriteConsent(mode: FileWriteConsent['mode'] = 'open'): void {
  syncLegacyAutosaveStores(mode === 'reauthorize' ? 'file_permission_needed' : 'file_unsaved', null)
}
