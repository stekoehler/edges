/**
 * "Keep this program" — landing a received `.edges` durably in the coach's library.
 *
 * This is the one deliberate action of the receive flow, and it is the only path in the app that
 * can put a *new* file into the vault folder. Everything before it is reversible browsing; after
 * it, the program is hers on disk and ordinary write-through takes over.
 *
 * Three things it deliberately does not do:
 *
 * - **No re-pack.** The bytes she was sent are the bytes written. A newer sender's app may carry
 *   fields this one does not understand, and re-packing would quietly drop them (E6).
 * - **No separate permission ceremony.** The folder-write prompt rides on this click, which is why
 *   the vault is picked read-only and upgraded lazily here (see `vaultDirectoryWriteAccess`).
 * - **No library bookkeeping.** It writes the file and binds it; the shell records the library row,
 *   because the shell is what holds the loaded package's title and skater.
 */

import { loadFileBinding } from '../storage/fileBindings'
import {
  bindHandleForDocument,
  fsaaAvailable,
  pickSaveFileHandle,
  writePackageAtomically,
} from '../storage/nativeFile'
import { syncLegacyAutosaveStores } from '../storage/durability'
import { DEFAULT_PACK_POLICY, type PackPolicy } from '../storage/packPolicy'
import { loadRecentRecords } from './recentsIndex'
import {
  createVaultFileHandle,
  getVaultBinding,
  removeVaultFile,
  vaultFileExists,
} from './vault'

/** Enough to tell the coach *which* program she already has, without loading it. */
export interface ExistingProgram {
  documentId: string
  displayName: string
  title?: string
  lastModifiedAt?: number
}

export interface KeepProgramInput {
  documentId: string
  /** Exact bytes as received. */
  bytes: Uint8Array
  /** Usually the name of the file she was sent. */
  displayName: string
  /** Carried from the received package, so a file that arrived with music keeps its music. */
  packPolicy?: PackPolicy
  /** Set once the coach has answered the "you already have this" question. */
  resolution?: 'replace' | 'keep-both'
}

export type KeepProgramOutcome =
  /** On disk and bound — write-through is live. */
  | { kind: 'kept'; displayName: string; inVault: boolean }
  /** Same documentId already in the library; ask before overwriting anything. */
  | { kind: 'duplicate'; existing: ExistingProgram }
  /**
   * This browser cannot bind a writable file at all (Safari, Firefox). The shell falls back to a
   * download through the storage seam — durability is deliberately left alone, so nothing here
   * ever reports a save that did not happen.
   */
  | { kind: 'unsupported'; displayName: string }
  /** She dismissed the save dialog, or declined the folder prompt. */
  | { kind: 'cancelled' }

/** Cap on the ` (n)` search — a folder with 50 copies of one program is a different problem. */
const MAX_NAME_ATTEMPTS = 50

function withSuffix(displayName: string, n: number): string {
  const dot = displayName.toLowerCase().lastIndexOf('.edges')
  if (dot === -1) return `${displayName} (${n})`
  return `${displayName.slice(0, dot)} (${n})${displayName.slice(dot)}`
}

/** First ` (n)` name the vault folder does not already hold. */
async function uniqueVaultName(displayName: string): Promise<string> {
  if (!(await vaultFileExists(displayName))) return displayName
  for (let n = 2; n < MAX_NAME_ATTEMPTS; n++) {
    const candidate = withSuffix(displayName, n)
    if (!(await vaultFileExists(candidate))) return candidate
  }
  return withSuffix(displayName, Date.now())
}

/** The library row for this documentId, if the coach already has this program. */
export async function findExistingProgram(documentId: string): Promise<ExistingProgram | null> {
  const binding = await loadFileBinding(documentId)
  if (binding) {
    return {
      documentId,
      displayName: binding.displayName,
      lastModifiedAt: binding.lastFileSaveAt ?? undefined,
    }
  }
  const recents = await loadRecentRecords()
  const row = recents.find((r) => r.documentId === documentId)
  if (!row) return null
  return {
    documentId,
    displayName: row.displayName,
    title: row.title,
    lastModifiedAt: row.lastModifiedAt ?? row.lastOpenedAt,
  }
}

export async function keepProgram(input: KeepProgramInput): Promise<KeepProgramOutcome> {
  const packPolicy = input.packPolicy ?? DEFAULT_PACK_POLICY

  // Ask before touching anything she already has. Only skipped once she has answered.
  if (!input.resolution) {
    const existing = await findExistingProgram(input.documentId)
    if (existing) return { kind: 'duplicate', existing }
  }

  // Safari and Firefox cannot hand back a writable handle at all. Handing the bytes to the browser
  // is the shell's job — file *output* goes through the storage seam, not from here (R5).
  if (!fsaaAvailable()) {
    return { kind: 'unsupported', displayName: input.displayName }
  }

  const vault = await getVaultBinding()
  const useVault = Boolean(vault?.handle)
  const targetName =
    useVault && input.resolution === 'keep-both'
      ? await uniqueVaultName(input.displayName)
      : input.displayName

  let handle: FileSystemFileHandle | null = null
  let inVault = false
  let createdInVault = false

  if (useVault) {
    // Whether the file is new matters only for cleanup below — replacing an existing file must
    // never delete it on a failed write.
    createdInVault = !(await vaultFileExists(targetName))
    // The folder-write prompt happens here, inside the coach's click. This is the whole reason
    // the vault is bound read-only and upgraded lazily.
    handle = await createVaultFileHandle(targetName, { requestPermission: true })
    inVault = handle != null
  }

  // No vault, or she declined the folder prompt — fall back to the native save dialog. This is
  // also the desktop path, which has no directory picker at all.
  if (!handle) {
    createdInVault = false
    handle = await pickSaveFileHandle(targetName)
  }
  if (!handle) return { kind: 'cancelled' }

  try {
    await writePackageAtomically(handle, input.bytes)
  } catch (err) {
    if (createdInVault) await removeVaultFile(targetName)
    throw err
  }

  await bindHandleForDocument(input.documentId, handle, packPolicy)
  // The bytes are on disk now, so say so — otherwise the hint sits on "recovery copy in browser
  // only" until some later edit happens to trigger a write-through, which reads as a failed save.
  syncLegacyAutosaveStores('file_saved', Date.now())
  return { kind: 'kept', displayName: handle.name || targetName, inVault }
}
