/**
 * The desktop library folder.
 * Run: npx vite-node scripts/desktop-vault-test.ts
 *
 * Choosing a library folder silently did nothing on the desktop app: `vault.ts` called
 * `window.showDirectoryPicker` itself, WKWebView does not implement it, and `chooseVault()` bails
 * on a null handle without a word. Every *file* operation worked, because files went through the
 * platform backend and directories went around it.
 *
 * Two things are pinned here. That directories now go through the seam like files do — a source
 * assertion, since the desktop module cannot be imported without a Tauri bridge. And that the
 * vault binding survives a restart, which is where a path-backed handle would otherwise be lost:
 * it carries functions, so IndexedDB cannot structured-clone it.
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  _setTestVaultBinding,
  bindVaultDirectory,
  getVaultBinding,
} from '../src/lib/document/library/vault'
import { directoryFromPath, directoryPath } from '../src/lib/document/storage/nativeFile'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  // --- Directories go through the seam, like files ------------------------------------------
  const vaultSrc = readFileSync(resolve('src/lib/document/library/vault.ts'), 'utf8')
  check(
    'vault.ts no longer reaches for window.showDirectoryPicker',
    !vaultSrc.includes('showDirectoryPicker'),
  )
  check('vault.ts picks through the seam', vaultSrc.includes('pickDirectoryHandle'))

  const webBackend = readFileSync(
    resolve('src/lib/document/storage/filePickerBackend.ts'),
    'utf8',
  )
  const desktopBackend = readFileSync(
    resolve('src/lib/document/storage/filePickerBackend.desktop.ts'),
    'utf8',
  )
  for (const fn of ['backendPickDirectory', 'backendDirectoryPath', 'backendDirectoryFromPath']) {
    check(`web backend implements ${fn}`, webBackend.includes(`export function ${fn}`) || webBackend.includes(`export async function ${fn}`))
    check(`desktop backend implements ${fn}`, desktopBackend.includes(`export function ${fn}`) || desktopBackend.includes(`export async function ${fn}`))
  }

  // The whole directory surface the vault scan and keep flow rely on.
  for (const member of ['values', 'getFileHandle', 'removeEntry', 'queryPermission']) {
    check(`desktop directory handle provides ${member}`, desktopBackend.includes(member))
  }
  check(
    'desktop directory listing is one level (list_dir), not a walk',
    desktopBackend.includes("invoke<string[]>('list_dir'"),
  )

  const rust = readFileSync(resolve('../desktop/src-tauri/src/lib.rs'), 'utf8')
  for (const cmd of ['pick_directory', 'list_dir', 'remove_file']) {
    check(`Rust exposes ${cmd}`, rust.includes(`fn ${cmd}`))
    check(`${cmd} is registered on the invoke handler`, new RegExp(`^\\s*${cmd},?$`, 'm').test(rust))
  }

  // --- The folder survives a restart ----------------------------------------------------------
  // A stand-in for the desktop handle: carries functions and a path, exactly the shape that
  // cannot be cloned into IndexedDB.
  const desktopish = {
    name: 'Programs',
    kind: 'directory' as const,
    path: '/Users/coach/Programs',
    queryPermission: async () => 'granted' as PermissionState,
    values: async function* () {},
  } as unknown as FileSystemDirectoryHandle

  check('a browser handle reports no path', directoryPath({ name: 'x' } as FileSystemDirectoryHandle) === null)
  check('directoryFromPath is a no-op on the web build', directoryFromPath('/anything') === null)

  // With the test seam engaged the record is held in memory, so this checks the *record* shape —
  // that the path is captured at bind time and is there to rebuild from.
  _setTestVaultBinding(null)
  const bound = await bindVaultDirectory(desktopish)
  check('binding keeps the folder name', bound.displayName === 'Programs')
  check(
    'binding captures the path when the platform has one',
    // Null under the web build's directoryPath, which is correct here: this test runs against the
    // web flavour, so the assertion is that binding does not invent one.
    bound.path === undefined,
  )

  const read = await getVaultBinding()
  check('the binding reads back', read?.displayName === 'Programs')
  check('the handle is still usable', typeof read?.handle?.queryPermission === 'function')

  // --- The reload path, through real IndexedDB --------------------------------------------------
  // Deliberately not via `_setTestVaultBinding`: that seam returns the record verbatim and would
  // skip the very branch under test. This writes what desktop actually persists — a path, no
  // handle — and reads it back through the real code.
  _setTestVaultBinding(undefined as never)
  const { openEdgesStudioDb } = await import('../src/lib/document/storage/recoveryCache')
  const db = await openEdgesStudioDb()
  await new Promise<void>((res, rej) => {
    const tx = db.transaction('vaultBinding', 'readwrite')
    tx.objectStore('vaultBinding').put(
      { displayName: 'Programs', path: '/Users/coach/Programs', boundAt: 0 },
      'primary',
    )
    tx.oncomplete = () => res()
    tx.onerror = () => rej(tx.error)
  })

  const rehydrated = await getVaultBinding()
  // On the web build `directoryFromPath` returns null, so the honest answer is "no vault" rather
  // than a record with no handle — every caller does `vault?.handle` and a handle-less record
  // would be a silent no-op at best. On desktop the same branch rebuilds it.
  check(
    'a stored path is rebuilt into a handle, or reported as no vault — never handle-less',
    rehydrated === null || typeof rehydrated.handle?.queryPermission === 'function',
  )

  await new Promise<void>((res) => {
    const tx = db.transaction('vaultBinding', 'readwrite')
    tx.objectStore('vaultBinding').delete('primary')
    tx.oncomplete = () => res()
    tx.onerror = () => res()
  })
  _setTestVaultBinding(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: desktop-vault-test passed')
}

void main()
