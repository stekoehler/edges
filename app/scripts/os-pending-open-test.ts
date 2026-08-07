/**
 * OS-handed file open — Finder double-click at launch and while already running.
 * Run: npx vite-node scripts/os-pending-open-test.ts
 *
 * Two bugs this pins down, both of which shipped:
 *
 * 1. The warm-launch path had no listener at all. Rust queued the path and emitted
 *    `edges://open-file`; nothing in the frontend ever subscribed, and `onMount` runs once, so a
 *    second double-click did nothing and the window just sat there.
 * 2. `openPendingOsFile` popped one path and left the rest queued, so a multi-file Open resurfaced
 *    a file the coach never asked for at the *next* launch.
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { documentStorage } from '../src/lib/document/storage/browser'
import { openPendingOsFile } from '../src/lib/document/lifecycle'
import { createBlankProgram } from '../src/lib/package/programFactory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

/** A path-backed handle shaped like the desktop backend's, minus the Tauri bridge. */
function fakeHandle(name: string): FileSystemFileHandle {
  return {
    name,
    kind: 'file' as const,
    queryPermission: async () => 'granted' as PermissionState,
    requestPermission: async () => 'granted' as PermissionState,
    getFile: async () => new File([new Uint8Array([1, 2, 3])], name),
  } as unknown as FileSystemFileHandle
}

/** A real package — the normalizer runs on open, so a hand-stubbed program does not survive it. */
function realPackage(title: string) {
  const blank = createBlankProgram()
  blank.meta = { ...(blank.meta ?? {}), title }
  return documentStorage.workspaceLoadedPackage(blank)
}

async function main() {
  // --- Bug 2: the drain leaves nothing behind -------------------------------------------------
  const realTake = documentStorage.takePendingOpenHandle
  const realLoad = documentStorage.loadPackageFile

  // Last-in-first-out, matching Rust's Vec::pop — so "c" is the most recent.
  const queue = [fakeHandle('a.edges'), fakeHandle('b.edges'), fakeHandle('c.edges')]
  documentStorage.takePendingOpenHandle = async () => queue.pop() ?? null
  documentStorage.loadPackageFile = (file: File) => realPackage(file.name)

  try {
    const result = await openPendingOsFile()
    check('opens the queued file', result != null)
    check('opens the most recent of several', result?.fileName === 'c.edges')
    check('drains the queue — nothing resurfaces next launch', queue.length === 0)

    // The payload of bug 1: the result carries the real filename, so the library records what the
    // coach actually opened rather than a name regenerated from the title.
    check('result carries the real filename', result?.fileName === 'c.edges')

    const empty = await openPendingOsFile()
    check('empty queue resolves to null', empty === null)
  } finally {
    documentStorage.takePendingOpenHandle = realTake
    documentStorage.loadPackageFile = realLoad
  }

  // --- Bug 1: the seam exposes a subscription, and the shell actually uses it ------------------
  check(
    'seam exposes subscribePendingOpen',
    typeof documentStorage.subscribePendingOpen === 'function',
  )

  let fired = 0
  const stop = documentStorage.subscribePendingOpen(() => {
    fired++
  })
  check('subscribe returns a teardown', typeof stop === 'function')
  stop()
  stop() // idempotent — a double teardown must not throw
  check('web backend never fires (no OS hands a browser a file)', fired === 0)

  // The actual regression: a listener existed on the Rust side and nothing consumed it. A source
  // assertion is the only headless way to catch the wiring going missing again, since the event
  // itself cannot fire outside a Tauri build.
  const appSrc = readFileSync(resolve('src/App.svelte'), 'utf8')
  check('App.svelte subscribes to pending opens', appSrc.includes('subscribePendingOpen'))
  check('App.svelte tears the subscription down', appSrc.includes('stopPendingOpen()'))

  const desktopSrc = readFileSync(
    resolve('src/lib/document/storage/filePickerBackend.desktop.ts'),
    'utf8',
  )
  check(
    'desktop backend listens for the Rust event name',
    desktopSrc.includes('edges://open-file'),
  )

  const rustSrc = readFileSync(
    resolve('../desktop/src-tauri/src/lib.rs'),
    'utf8',
  )
  check('Rust still emits that exact event name', rustSrc.includes('edges://open-file'))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: os-pending-open-test passed')
}

void main()
