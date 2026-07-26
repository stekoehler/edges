/**
 * File System Access API capability — feature-detect, permissions, atomic writes.
 */

import { saveFileBinding, type FileBindingRecord } from './fileBindings'

export class FileStorageError extends Error {
  readonly code: 'permission_denied' | 'file_missing' | 'write_failed' | 'unsupported'

  constructor(code: FileStorageError['code'], message: string) {
    super(message)
    this.name = 'FileStorageError'
    this.code = code
  }
}

export function fsaaAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showOpenFilePicker' in window &&
    'showSaveFilePicker' in window &&
    typeof FileSystemFileHandle !== 'undefined'
  )
}

export async function verifyFilePermission(
  handle: FileSystemFileHandle,
  mode: FileSystemPermissionMode = 'readwrite',
): Promise<boolean> {
  if (!handle.queryPermission) return true
  const state = await handle.queryPermission({ mode })
  if (state === 'granted') return true
  if (state === 'denied') return false
  if (!handle.requestPermission) return false
  const requested = await handle.requestPermission({ mode })
  return requested === 'granted'
}

export function resolveFileError(err: unknown): { message: string; code: FileStorageError['code'] } {
  if (err instanceof FileStorageError) {
    return { message: err.message, code: err.code }
  }
  const name = err instanceof Error ? err.name : ''
  if (name === 'NotFoundError') {
    return {
      code: 'file_missing',
      message: 'The file was moved or deleted. Choose the file again or pick a new location.',
    }
  }
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return {
      code: 'permission_denied',
      message: 'Permission to save this file was denied. Choose the file again to re-authorize.',
    }
  }
  return {
    code: 'write_failed',
    message: err instanceof Error ? err.message : 'Could not save to file.',
  }
}

const EDGES_FILE_TYPES: FilePickerAcceptType[] = [
  {
    description: 'EDGES program',
    accept: { 'application/zip': ['.edges'] },
  },
]

export async function pickOpenFileHandle(): Promise<FileSystemFileHandle | null> {
  if (!fsaaAvailable() || !window.showOpenFilePicker) return null
  try {
    const handles = await window.showOpenFilePicker({
      multiple: false,
      types: EDGES_FILE_TYPES,
    })
    return handles[0] ?? null
  } catch {
    return null
  }
}

export async function pickSaveFileHandle(suggestedName: string): Promise<FileSystemFileHandle | null> {
  if (!fsaaAvailable() || !window.showSaveFilePicker) return null
  try {
    return await window.showSaveFilePicker({
      suggestedName,
      types: EDGES_FILE_TYPES,
    })
  } catch {
    return null
  }
}

/** Write full package bytes — createWritable replaces file atomically on close. */
export async function writePackageAtomically(
  handle: FileSystemFileHandle,
  bytes: Uint8Array,
): Promise<void> {
  if (!fsaaAvailable()) {
    throw new FileStorageError('unsupported', 'Automatic file saving is not available in this browser.')
  }
  const ok = await verifyFilePermission(handle, 'readwrite')
  if (!ok) {
    throw new FileStorageError('permission_denied', 'Permission to save this file was denied.')
  }
  try {
    const writable = await handle.createWritable()
    await writable.write(bytes)
    await writable.close()
  } catch (err) {
    const resolved = resolveFileError(err)
    throw new FileStorageError(resolved.code, resolved.message)
  }
}

export async function readHandleBytes(handle: FileSystemFileHandle): Promise<Uint8Array> {
  const ok = await verifyFilePermission(handle, 'read')
  if (!ok) {
    throw new FileStorageError('permission_denied', 'Permission to read this file was denied.')
  }
  try {
    const file = await handle.getFile()
    return new Uint8Array(await file.arrayBuffer())
  } catch (err) {
    const resolved = resolveFileError(err)
    throw new FileStorageError(resolved.code, resolved.message)
  }
}

export async function bindHandleForDocument(
  documentId: string,
  handle: FileSystemFileHandle,
  packPolicy: FileBindingRecord['packPolicy'],
): Promise<FileBindingRecord> {
  const record = {
    documentId,
    handle,
    displayName: handle.name,
    lastFileSaveAt: null as number | null,
    packPolicy,
    createdAt: Date.now(),
  }
  await saveFileBinding(record)
  return record
}
