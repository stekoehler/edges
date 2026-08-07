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
  event?: {
    listen: (event: string, handler: () => void) => Promise<() => void>
  }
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

/**
 * A path-backed stand-in for FileSystemDirectoryHandle — the coach's library folder.
 *
 * Same trade as `pathHandle`: permissions collapse to constants because a folder the user chose in
 * a native dialog stays readable and writable, and a path survives a restart where a browser
 * directory handle does not.
 *
 * `path` is exposed deliberately. The vault binding persists *that* rather than this object, which
 * carries functions and so cannot be structured-cloned into IndexedDB — the reason a desktop vault
 * would otherwise be forgotten on every restart.
 */
function dirHandle(path: string): FileSystemDirectoryHandle {
  const join = (name: string) => `${path.replace(/[/\\]$/, '')}/${name}`

  return {
    name: baseName(path),
    kind: 'directory' as const,
    path,
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,

    // The vault scan iterates this. One level only, matching the browser's behaviour for the
    // folder the coach actually picked.
    async *values() {
      const names = await invoke<string[]>('list_dir', { path })
      for (const name of names) yield pathHandle(join(name))
    },

    getFileHandle: async (name: string, options?: { create?: boolean }) => {
      const target = join(name)
      if (!options?.create) {
        const exists = await invoke<boolean>('file_exists', { path: target })
        if (!exists) {
          // Must present exactly as the browser does, so resolveFileError maps it to
          // 'file_missing' and the coach is offered the file again rather than a raw OS string.
          throw Object.assign(new Error(`${name} not found`), { name: 'NotFoundError' })
        }
      }
      // No file is created here even when `create` is set: write_file_atomic makes it on commit.
      // Nothing observes the difference, and a failed write leaves no empty file behind (E7).
      return pathHandle(target)
    },

    removeEntry: async (name: string) => {
      await invoke<void>('remove_file', { path: join(name) })
    },
  } as unknown as FileSystemDirectoryHandle
}

/** The path behind a desktop directory handle, if it is one. Null for a browser handle. */
export function backendDirectoryPath(
  handle: FileSystemDirectoryHandle | null | undefined,
): string | null {
  const path = (handle as unknown as { path?: unknown } | null | undefined)?.path
  return typeof path === 'string' && path ? path : null
}

/** Rebuild a directory handle from a persisted path — no dialog, no user gesture. */
export function backendDirectoryFromPath(path: string): FileSystemDirectoryHandle | null {
  return path ? dirHandle(path) : null
}

export async function backendPickDirectory(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const path = await invoke<string | null>('pick_directory')
    return path ? dirHandle(path) : null
  } catch {
    return null
  }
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

/**
 * Double-clicking a .edges while the app is *already running*.
 *
 * The cold-launch case is covered by draining the queue once at boot, but `onMount` runs exactly
 * once — so without this, a second double-click queued a path that nothing ever popped and the app
 * simply sat there looking broken.
 *
 * The payload is deliberately ignored. Rust pushes onto the queue *before* it emits, so the queue
 * is the authority and this is only a nudge to go drain it. That also makes the cold-launch race
 * harmless: if boot and this listener both drain, `take_pending_open` pops under a mutex, so one
 * gets the path and the other gets nothing.
 */
export function backendSubscribePendingOpen(onPending: () => void): () => void {
  const tauri = (globalThis as { __TAURI__?: TauriGlobal }).__TAURI__
  if (!tauri?.event) return () => {}

  let unlisten: (() => void) | null = null
  let stopped = false

  void tauri.event
    .listen('edges://open-file', onPending)
    .then((fn) => {
      // Teardown can win the race against listen() resolving — then we unlisten immediately
      // rather than leaking a listener into the next document.
      if (stopped) fn()
      else unlisten = fn
    })
    .catch(() => {
      /* no listener is survivable: cold-boot drain still works */
    })

  return () => {
    stopped = true
    unlisten?.()
    unlisten = null
  }
}
