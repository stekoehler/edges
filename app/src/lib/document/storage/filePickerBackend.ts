/**
 * Platform file-picking backend — browser (File System Access API).
 *
 * This is the *only* part of `nativeFile.ts` that differs between the web app and the desktop
 * shell, which is why it is the seam. Everything else in that module — permissions, atomic write,
 * error translation, the in-memory mock handles — works through the `FileSystemFileHandle`
 * interface and needs no platform variant.
 *
 * The desktop build swaps this file for `filePickerBackend.desktop.ts` via a Vite alias
 * (see vite.config.ts). Capability is decided by what gets imported at build time, not by an
 * `if (isTauri)` branch — core doctrine R4.
 */

const EDGES_FILE_TYPES: FilePickerAcceptType[] = [
  {
    description: 'EDGES program',
    accept: { 'application/zip': ['.edges'] },
  },
]

/** True when this platform can hand back a durable, writable file handle. */
export function backendAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showOpenFilePicker' in window &&
    'showSaveFilePicker' in window &&
    typeof FileSystemFileHandle !== 'undefined'
  )
}

export async function backendPickOpen(): Promise<FileSystemFileHandle | null> {
  if (!backendAvailable() || !window.showOpenFilePicker) return null
  try {
    const handles = await window.showOpenFilePicker({ multiple: false, types: EDGES_FILE_TYPES })
    return handles[0] ?? null
  } catch {
    return null
  }
}

export async function backendPickSave(suggestedName: string): Promise<FileSystemFileHandle | null> {
  if (!backendAvailable() || !window.showSaveFilePicker) return null
  try {
    return await window.showSaveFilePicker({ suggestedName, types: EDGES_FILE_TYPES })
  } catch {
    return null
  }
}

/**
 * The coach's library folder.
 *
 * Asked for read access only: the stronger "edit files in this folder" prompt is requested lazily,
 * and only for a coach who actually keeps a program someone sent her (see `vaultDirectoryWriteAccess`).
 */
export async function backendPickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  if (!backendAvailable() || !window.showDirectoryPicker) return null
  try {
    return await window.showDirectoryPicker({ mode: 'read' })
  } catch {
    return null
  }
}

/**
 * A browser directory handle is an opaque object, not a path — it is persisted by structured
 * clone, so there is nothing to rebuild it *from*. Both of these exist so the vault binding can
 * take one code path on either platform instead of asking which one it is on.
 */
export function backendDirectoryPath(
  _handle: FileSystemDirectoryHandle | null | undefined,
): string | null {
  return null
}

export function backendDirectoryFromPath(_path: string): FileSystemDirectoryHandle | null {
  return null
}

/**
 * A file the OS asked us to open (double-clicked in a file manager), if one is waiting.
 *
 * Always null in a browser — there is no such concept. It exists on this side of the seam so the
 * shared code path is identical on both platforms and callers need no capability check.
 */
export async function backendTakePendingOpen(): Promise<FileSystemFileHandle | null> {
  return null
}

/**
 * Notify when the OS hands us a file *while the app is already running*.
 *
 * A browser is never handed a file by the OS, so this never fires here and the teardown is a
 * no-op. Same reasoning as `backendTakePendingOpen`: the shared boot path stays identical on both
 * platforms and no caller has to ask which one it is running on.
 */
export function backendSubscribePendingOpen(_onPending: () => void): () => void {
  return () => {}
}
