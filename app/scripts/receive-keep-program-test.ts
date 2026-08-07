/**
 * "Keep this program" — landing a received .edges durably.
 * Run: npx vite-node scripts/receive-keep-program-test.ts
 *
 * The branch that matters most is the last one: on a browser that cannot bind a file, keeping must
 * never leave durability claiming a save that did not happen.
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  keepProgram,
  findExistingProgram,
  type KeepProgramOutcome,
} from '../src/lib/document/library/keepProgram'
import { _setTestVaultBinding } from '../src/lib/document/library/vault'
import { _setTestRecentsStore } from '../src/lib/document/library/recentsIndex'
import { _setTestFileBindings } from '../src/lib/document/storage/fileBindings'
import {
  _setTestFsaaAvailable,
  createInMemoryFileHandle,
  readMockHandleBytes,
} from '../src/lib/document/storage/nativeFile'
import { durabilityStatus } from '../src/lib/document/storage/durability'
import type { FileBindingRecord } from '../src/lib/document/storage/fileBindings'
import type { RecentRecord, VaultBindingRecord } from '../src/lib/document/library/types'
import { get } from 'svelte/store'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const BYTES = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3, 4])

/**
 * A directory handle backed by a plain Map — enough for getFileHandle/create, removeEntry, and the
 * lazy readwrite upgrade the keep action performs.
 */
function fakeVaultDir(options?: { grantWrite?: boolean }) {
  const files = new Map<string, FileSystemFileHandle>()
  let writeGranted = options?.grantWrite ?? false
  const requested: string[] = []

  const handle = {
    name: 'Programs',
    kind: 'directory' as const,
    queryPermission: async (opts?: { mode?: string }) =>
      (opts?.mode === 'readwrite' && !writeGranted ? 'prompt' : 'granted') as PermissionState,
    requestPermission: async (opts?: { mode?: string }) => {
      requested.push(opts?.mode ?? 'read')
      writeGranted = true
      return 'granted' as PermissionState
    },
    getFileHandle: async (name: string, opts?: { create?: boolean }) => {
      const existing = files.get(name)
      if (existing) return existing
      if (!opts?.create) throw Object.assign(new Error('nope'), { name: 'NotFoundError' })
      const created = createInMemoryFileHandle(name)
      files.set(name, created)
      return created
    },
    removeEntry: async (name: string) => {
      files.delete(name)
    },
  } as unknown as FileSystemDirectoryHandle

  return { handle, files, requested: () => requested }
}

function bindVault(dir: FileSystemDirectoryHandle | null) {
  _setTestVaultBinding(
    dir ? ({ displayName: 'Programs', handle: dir, boundAt: 0 } as VaultBindingRecord) : null,
  )
}

function resetSeams() {
  _setTestFileBindings(new Map<string, FileBindingRecord>())
  _setTestRecentsStore(new Map<string, RecentRecord>())
  bindVault(null)
  _setTestFsaaAvailable(true)
}

async function main() {
  // --- Vault path: the copy lands IN the folder ------------------------------------------------
  resetSeams()
  const vault = fakeVaultDir()
  bindVault(vault.handle)

  const kept = await keepProgram({
    documentId: 'doc-1',
    bytes: BYTES,
    displayName: 'anna-sp.edges',
  })
  check('vault keep succeeds', kept.kind === 'kept')
  check('vault keep reports inVault', kept.kind === 'kept' && kept.inVault)
  check('file landed in the vault folder', vault.files.has('anna-sp.edges'))
  const written = vault.files.get('anna-sp.edges')
  check(
    'bytes written verbatim',
    Boolean(written) && readMockHandleBytes(written!).every((b, i) => b === BYTES[i]),
  )
  check('readwrite was requested, not assumed', vault.requested().includes('readwrite'))
  check('durability reports the file as saved', get(durabilityStatus) === 'file_saved')

  // --- Duplicate: never silently overwrite ------------------------------------------------------
  const dupe = await keepProgram({
    documentId: 'doc-1',
    bytes: BYTES,
    displayName: 'anna-sp.edges',
  })
  check('same documentId asks first', dupe.kind === 'duplicate')
  check(
    'duplicate carries the existing row',
    dupe.kind === 'duplicate' && dupe.existing.documentId === 'doc-1',
  )

  // --- Keep both: a free name, original untouched ------------------------------------------------
  const both = await keepProgram({
    documentId: 'doc-1',
    bytes: BYTES,
    displayName: 'anna-sp.edges',
    resolution: 'keep-both',
  })
  check('keep-both writes a second file', both.kind === 'kept')
  check('keep-both suffixes before the extension', both.kind === 'kept' && both.displayName === 'anna-sp (2).edges')
  check('original still there', vault.files.has('anna-sp.edges'))
  check('both files present', vault.files.size === 2)

  // --- Replace: reuses the same name ------------------------------------------------------------
  const replaced = await keepProgram({
    documentId: 'doc-1',
    bytes: BYTES,
    displayName: 'anna-sp.edges',
    resolution: 'replace',
  })
  check('replace keeps the name', replaced.kind === 'kept' && replaced.displayName === 'anna-sp.edges')
  check('replace did not add a third file', vault.files.size === 2)

  // --- Declining the folder prompt must not silently succeed -------------------------------------
  resetSeams()
  const refusing = fakeVaultDir()
  ;(refusing.handle as unknown as { requestPermission: () => Promise<PermissionState> })
    .requestPermission = async () => 'denied' as PermissionState
  bindVault(refusing.handle)
  // With no vault write access and no save picker available under vite-node, this cancels rather
  // than inventing a location.
  const declined = await keepProgram({
    documentId: 'doc-2',
    bytes: BYTES,
    displayName: 'sam-fs.edges',
  })
  check('declined folder prompt does not write to the vault', !refusing.files.has('sam-fs.edges'))
  check('declined folder prompt cancels', declined.kind === 'cancelled')

  // --- No FSAA: hands back to the shell, never a claimed save ------------------------------------
  resetSeams()
  _setTestFsaaAvailable(false)
  durabilityStatus.set('cache_saved')

  const noFsaa: KeepProgramOutcome = await keepProgram({
    documentId: 'doc-3',
    bytes: BYTES,
    displayName: 'jordan-sp.edges',
  })

  check('no-FSAA reports unsupported', noFsaa.kind === 'unsupported')
  check(
    'no-FSAA passes the filename back for the download',
    noFsaa.kind === 'unsupported' && noFsaa.displayName === 'jordan-sp.edges',
  )
  // The whole point of the branch: a browser that cannot save to a file must never end up
  // displaying "Saved to your file".
  check('no-FSAA never claims the file is saved', get(durabilityStatus) !== 'file_saved')
  check('no-FSAA binds nothing', (await findExistingProgram('doc-3')) === null)

  // File output is the shell's job through the seam — this module must not reach into the packer
  // itself (R5, enforced by scan_document_modularity.py).
  const keepSrc = readFileSync(
    resolve('src/lib/document/library/keepProgram.ts'),
    'utf8',
  )
  check('keepProgram does not import the packer', !keepSrc.includes('package/edges'))
  const appSrc = readFileSync(resolve('src/App.svelte'), 'utf8')
  check("the shell downloads on the unsupported branch", appSrc.includes("downloadPackage(bytes,"))

  // --- findExistingProgram sees recents, not just bindings ---------------------------------------
  resetSeams()
  _setTestRecentsStore(
    new Map<string, RecentRecord>([
      [
        'doc-9',
        {
          documentId: 'doc-9',
          displayName: 'old.edges',
          title: 'Old program',
          lastOpenedAt: 5,
          lastModifiedAt: 7,
          source: 'opened',
        },
      ],
    ]),
  )
  const fromRecents = await findExistingProgram('doc-9')
  check('duplicate check consults recents', fromRecents?.displayName === 'old.edges')
  check('unknown documentId is not a duplicate', (await findExistingProgram('doc-nope')) === null)

  // Leave global seams as we found them.
  _setTestFsaaAvailable(null)
  _setTestVaultBinding(null)
  _setTestFileBindings(null)
  _setTestRecentsStore(null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: receive-keep-program-test passed')
}

void main()
