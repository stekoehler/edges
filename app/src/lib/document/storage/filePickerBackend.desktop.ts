/**
 * Platform file-picking backend — desktop (Tauri).
 *
 * Swapped in for `filePickerBackend.ts` by a Vite alias when EDGES_TARGET=desktop. WKWebView has
 * no File System Access API at all, so the browser backend cannot work here; this one talks to the
 * five Rust commands in desktop/src-tauri/src/lib.rs through `invoke`.
 *
 * It hands back an object shaped like a `FileSystemFileHandle` but backed by a **path**. That is
 * the whole point of the desktop build:
 *
 * - Permissions collapse to constants. A path the user chose in a native dialog stays readable and
 *   writable, so the recurring "re-authorize file saving" prompt simply has nothing to do.
 * - A path survives a restart, where a browser handle does not reliably. "Open what I had last
 *   time" stops being best-effort.
 *
 * No @tauri-apps/* npm package is imported. `withGlobalTauri` puts `invoke` on the window, so the
 * web app's dependency tree — and the Cloudflare build that runs `npm ci` against its lockfile —
 * stay untouched by desktop tooling.
 */

interface TauriGlobal {
  core: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> }
}

function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const tauri = (globalThis as { __TAURI__?: TauriGlobal }).__TAURI__
  if (!tauri) return Promise.reject(new Error('Tauri bridge unavailable'))
  return tauri.core.invoke<T>(cmd, args)
}

export function backendAvailable(): boolean {
  return Boolean((globalThis as { __TAURI__?: TauriGlobal }).__TAURI__)
}

function baseName(path: string): string {
  const cut = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'))
  return cut === -1 ? path : path.slice(cut + 1)
}

function toBytes(value: unknown): Uint8Array {
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  if (ArrayBuffer.isView(value)) {
    const view = value as ArrayBufferView
    return new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
  }
  if (Array.isArray(value)) return Uint8Array.from(value as number[])
  throw new Error('unexpected file payload from the desktop bridge')
}

/**
 * A path-backed stand-in for FileSystemFileHandle.
 *
 * `createWritable` stages bytes and only commits on `close()`, matching the browser's
 * commit-on-close contract — and the commit itself is the Rust `write_file_atomic`, which writes
 * to a sibling temp file and renames. That makes the desktop write *more* durable than the browser
 * one, not merely equivalent (E7).
 */
function pathHandle(path: string): FileSystemFileHandle {
  const name = baseName(path)
  return {
    name,
    kind: 'file' as const,
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,
    getFile: async () => {
      const raw = await invoke<unknown>('read_file', { path })
      // A missing file must present as the browser does, so resolveFileError maps it to
      // 'file_missing' and the user gets "choose the file again" rather than a raw OS string.
      return new File([toBytes(raw) as unknown as BlobPart], name)
    },
    createWritable: async () => {
      let staged: Uint8Array | null = null
      return {
        write: async (data: BufferSource) => {
          staged = toBytes(data)
        },
        close: async () => {
          if (!staged) return
          await invoke<void>('write_file_atomic', { path, contents: Array.from(staged) })
        },
        abort: async () => {
          staged = null
        },
      }
    },
  } as unknown as FileSystemFileHandle
}

export async function backendPickOpen(): Promise<FileSystemFileHandle | null> {
  try {
    const path = await invoke<string | null>('pick_open_file')
    return path ? pathHandle(path) : null
  } catch {
    return null
  }
}

export async function backendPickSave(suggestedName: string): Promise<FileSystemFileHandle | null> {
  try {
    const path = await invoke<string | null>('pick_save_file', { suggestedName })
    return path ? pathHandle(path) : null
  } catch {
    return null
  }
}

export async function backendTakePendingOpen(): Promise<FileSystemFileHandle | null> {
  try {
    const path = await invoke<string | null>('take_pending_open')
    return path ? pathHandle(path) : null
  } catch {
    return null
  }
}
