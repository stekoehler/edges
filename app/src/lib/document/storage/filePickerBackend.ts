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
