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

let _testFsaaAvailable: boolean | null = null

/** Test-only — override FSAA feature detection. */
export function _setTestFsaaAvailable(available: boolean | null): void {
  _testFsaaAvailable = available
}

export function fsaaAvailable(): boolean {
  if (_testFsaaAvailable !== null) return _testFsaaAvailable
  return (
    typeof window !== 'undefined' &&
    'showOpenFilePicker' in window &&
    'showSaveFilePicker' in window &&
    typeof FileSystemFileHandle !== 'undefined'
  )
}

export type FilePermissionState = 'granted' | 'denied' | 'prompt'

export async function queryFilePermission(
  handle: FileSystemFileHandle,
  mode: FileSystemPermissionMode = 'readwrite',
): Promise<FilePermissionState> {
  if (!handle.queryPermission) return 'granted'
  const state = await handle.queryPermission({ mode })
  return state === 'granted' || state === 'denied' || state === 'prompt' ? state : 'prompt'
}

/** User-gesture only — never call from autosave timers. */
export async function requestFilePermission(
  handle: FileSystemFileHandle,
  mode: FileSystemPermissionMode = 'readwrite',
): Promise<boolean> {
  const current = await queryFilePermission(handle, mode)
  if (current === 'granted') return true
  if (current === 'denied') return false
  if (!handle.requestPermission) return false
  const requested = await handle.requestPermission({ mode })
  return requested === 'granted'
}

/** @deprecated Use queryFilePermission / requestFilePermission */
export async function verifyFilePermission(
  handle: FileSystemFileHandle,
  mode: FileSystemPermissionMode = 'readwrite',
): Promise<boolean> {
  return (await queryFilePermission(handle, mode)) === 'granted'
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
export type WriteFailurePoint = 'after_createWritable' | 'mid_write' | 'before_close'

const MOCK_HANDLE = Symbol('mockFileHandle')

let _testWriteFailure: WriteFailurePoint | null = null

/** Test-only — inject failure points into mock in-memory file writes. */
export function _setTestWriteFailure(point: WriteFailurePoint | null): void {
  _testWriteFailure = point
}

type MockFileStore = {
  committed: Uint8Array
}

const mockStores = new WeakMap<FileSystemFileHandle, MockFileStore>()

function isMockHandle(handle: FileSystemFileHandle): boolean {
  return Boolean((handle as FileSystemFileHandle & { [MOCK_HANDLE]?: boolean })[MOCK_HANDLE])
}

/** Test-only — in-memory handle with commit-on-close semantics. */
export function createInMemoryFileHandle(
  name: string,
  initialBytes: Uint8Array = new Uint8Array(),
): FileSystemFileHandle {
  const store: MockFileStore = { committed: new Uint8Array(initialBytes) }
  const handle = {
    name,
    kind: 'file' as const,
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,
    getFile: async () => new File([store.committed], name),
    createWritable: async () => {
      const failure = _testWriteFailure
      if (failure === 'after_createWritable') {
        throw new Error('injected after_createWritable')
      }
      let staged: Uint8Array | null = null
      return {
        write: async (data: BufferSource) => {
          if (failure === 'mid_write') {
            throw new Error('injected mid_write')
          }
          const chunk =
            data instanceof Uint8Array
              ? data
              : new Uint8Array(data instanceof ArrayBuffer ? data : (data as ArrayBufferView).buffer)
          staged = new Uint8Array(chunk)
        },
        close: async () => {
          if (failure === 'before_close') {
            throw new Error('injected before_close')
          }
          if (staged) store.committed = staged
        },
        abort: async () => {
          staged = null
        },
      }
    },
    [MOCK_HANDLE]: true,
  } as FileSystemFileHandle & { [MOCK_HANDLE]: boolean }
  mockStores.set(handle, store)
  return handle
}

/** Test-only — read committed bytes from a mock handle. */
export function readMockHandleBytes(handle: FileSystemFileHandle): Uint8Array {
  const store = mockStores.get(handle)
  if (!store) throw new Error('not a mock handle')
  return new Uint8Array(store.committed)
}

/** Test-only — handle whose file was moved or deleted outside EDGES. */
export function createMissingFileHandle(name: string): FileSystemFileHandle {
  return {
    name,
    kind: 'file',
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,
    getFile: async () => {
      throw new DOMException('The object can not be found.', 'NotFoundError')
    },
    createWritable: async () => {
      throw new DOMException('The object can not be found.', 'NotFoundError')
    },
    [MOCK_HANDLE]: true,
  } as unknown as FileSystemFileHandle & { [MOCK_HANDLE]: boolean }
}

async function writePackageAtomicallyMock(handle: FileSystemFileHandle, bytes: Uint8Array): Promise<void> {
  const writable = await handle.createWritable!()
  await writable.write(bytes)
  await writable.close()
}

export async function writePackageAtomically(
  handle: FileSystemFileHandle,
  bytes: Uint8Array,
): Promise<void> {
  if (isMockHandle(handle)) {
    try {
      await writePackageAtomicallyMock(handle, bytes)
    } catch (err) {
      const resolved = resolveFileError(err)
      throw new FileStorageError(resolved.code, resolved.message)
    }
    return
  }

  if (!fsaaAvailable()) {
    throw new FileStorageError('unsupported', 'Automatic file saving is not available in this browser.')
  }
  const ok = await queryFilePermission(handle, 'readwrite')
  if (ok !== 'granted') {
    throw new FileStorageError(
      'permission_denied',
      'Permission to save this file was not granted. Use Save to file in EDGES to re-authorize.',
    )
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
  if (isMockHandle(handle)) {
    return readMockHandleBytes(handle)
  }

  const ok = await queryFilePermission(handle, 'read')
  if (ok !== 'granted') {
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
