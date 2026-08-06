/**
 * File storage errors and the translation from a platform error into one.
 *
 * Split out of `nativeFile.ts` so the web and desktop implementations of that module can both
 * depend on it. They cannot import each other: the desktop build swaps `./nativeFile` for
 * `./nativeFile.desktop` via a Vite alias, so an import of `./nativeFile` from inside the desktop
 * module would resolve to the desktop module itself.
 *
 * Nothing here touches the File System Access API or Tauri — it is the shared vocabulary, which is
 * why it is safe for both sides to own.
 */

export class FileStorageError extends Error {
  readonly code: 'permission_denied' | 'file_missing' | 'write_failed' | 'unsupported'

  constructor(code: FileStorageError['code'], message: string) {
    super(message)
    this.name = 'FileStorageError'
    this.code = code
  }
}

export type FilePermissionState = 'granted' | 'denied' | 'prompt'

export type WriteFailurePoint = 'after_createWritable' | 'mid_write' | 'before_close'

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
