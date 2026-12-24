/**
 * Document open/boot orchestration — thin helpers for App.svelte.
 * Athlete profile and UI status callbacks stay in the shell.
 */

import { get } from 'svelte/store'
import { documentStorage } from './storage/browser'
import { NEW_PROGRAM_PACK_POLICY, packPolicyFromFile } from './storage/packPolicy'
import {
  consentForOpenedHandleIfNeeded,
  type FileWriteConsent,
} from './fileAccessConsent'
import { setPackage } from './core'
import { program } from './core'
import { createBlankProgram, blankProgramOptionsFromAthlete } from '../package/programFactory'
import { withCapturedDesignInputs } from '../studio/designInputs'
import { athleteProfile } from './domains/athleteStore'
import type { LoadedPackage, ProgramDocument } from '../types'
import { programAudioBlob } from '../music/programAudio'
import { flushPendingWorkspaceAutosave } from './storage/recoveryCache'
import { findUnsavedBrowserCopy } from './unsavedCopy'
import type { RecoveryProgramSummary } from './storage/types'
import type { LibraryProgramRef } from './library/types'
import { isPlaceholderSkater } from '../package/athletePack'

export type { FileWriteConsent } from './fileAccessConsent'
export {
  consentForOpenedHandle,
  consentForOpenedHandleIfNeeded,
  clearDismissedOpenConsent,
  loadDismissedOpenConsentIds,
  persistDismissedOpenConsent,
  fileWriteConsentIfNeeded,
  grantFileWriteConsent,
  relocateBoundFile,
  relocatePrompt,
  relocatePromptIfBound,
  skipFileWriteConsent,
} from './fileAccessConsent'

export interface OpenEdgesResult {
  pkg: LoadedPackage
  consent?: FileWriteConsent
  /** The name of the file actually opened. Absent when the program came from recovery, which has
   *  no file behind it — callers fall back to a name derived from the title. */
  fileName?: string
}

/** A program that arrived from the receive surface and has not been kept yet. */
export interface ReceivedProgram extends OpenEdgesResult {
  /**
   * The exact bytes received. Held so that keeping the program writes the file she was *sent*
   * rather than a re-pack — a newer sender's app may carry fields this one does not understand,
   * and re-packing would quietly drop them (E6).
   */
  bytes: Uint8Array
}

/** Recovery candidates for boot prompt — newest first. */
export async function listRecoverablePrograms(): Promise<RecoveryProgramSummary[]> {
  return documentStorage.listRecoveryPrograms()
}

/** Restore a specific recovery-cache program by id. */
export async function restoreFromRecovery(documentId: string): Promise<import('../types').LoadedPackage | null> {
  const ws = await documentStorage.loadWorkspaceSnapshot(documentId)
  if (!ws?.program) return null
  const pkg = await documentStorage.workspaceLoadedPackage(ws.program, ws.audio)
  setPackage(pkg, { checkpointLabel: false })
  return pkg
}

/** @deprecated Prefer library Continue row; kept for tests. */
export async function bootFromWorkspace(): Promise<boolean> {
  const programs = await listRecoverablePrograms()
  if (!programs.length) return false
  return (await restoreFromRecovery(programs[0].documentId)) != null
}

/**
 * Opening a file replaces this browser's recovery copy, so edits that only exist there would be
 * lost. Whichever version is not opened goes to version history, and the coach is told.
 */
async function reconcileUnsavedCopy(
  filePkg: LoadedPackage,
  file: File,
  preferNewerUnsaved: boolean,
): Promise<LoadedPackage> {
  await flushPendingWorkspaceAutosave()
  const unsaved = await findUnsavedBrowserCopy(filePkg.program)
  if (!unsaved) return filePkg

  if (!preferNewerUnsaved || unsaved.savedAt <= file.lastModified) {
    await documentStorage.checkpointVersion(unsaved.program, 'Unsaved edits before open')
    return {
      ...filePkg,
      warnings: [
        ...(filePkg.warnings ?? []),
        'This browser also had unsaved edits to this program. They are in Version history.',
      ],
    }
  }

  await documentStorage.checkpointVersion(filePkg.program, `Version in ${file.name}`)
  const recovered = await documentStorage.workspaceLoadedPackage(unsaved.program, unsaved.audio)
  const sameTrack = recovered.program.music?.audioRef === filePkg.program.music?.audioRef
  const music =
    !programAudioBlob(recovered) && sameTrack
      ? { audioBlob: filePkg.audioBlob, musicMissing: filePkg.musicMissing }
      : {}
  return {
    ...recovered,
    ...music,
    manifest: filePkg.manifest,
    musicInFile: filePkg.musicInFile,
    athleteProfile: filePkg.athleteProfile,
    warnings: [
      ...(recovered.warnings ?? []),
      'Opened your newer unsaved edits. The version from your file is in Version history.',
    ],
  }
}

/** Open a `.edges` file; optional checkpoint of the current document first. */
export async function openEdgesFile(
  file: File,
  options?: {
    checkpointBefore?: ProgramDocument | null
    handle?: FileSystemFileHandle | null
    /** Library rows mean "my program", not "this exact file" — open newer unsaved edits if any. */
    preferNewerUnsaved?: boolean
  },
): Promise<OpenEdgesResult> {
  if (options?.checkpointBefore) {
    await documentStorage.checkpointVersion(options.checkpointBefore, 'Before open')
  }
  const filePkg = await documentStorage.loadPackageFile(file)
  const pkg = await reconcileUnsavedCopy(filePkg, file, options?.preferNewerUnsaved ?? false)
  setPackage(pkg, { checkpointLabel: `Opened ${file.name}` })
  if (options?.handle && pkg.program.documentId) {
    const packPolicy = packPolicyFromFile(filePkg)
    const consent = await consentForOpenedHandleIfNeeded(
      pkg.program.documentId,
      options.handle,
      packPolicy,
    )
    return { pkg, consent: consent ?? undefined, fileName: file.name }
  }
  return { pkg, fileName: file.name }
}

/** Chromium FSAA open picker; falls back to null when cancelled or unavailable. */
export async function openEdgesViaNativePicker(options?: {
  checkpointBefore?: ProgramDocument | null
}): Promise<OpenEdgesResult | null> {
  const handle = await documentStorage.pickOpenFileHandle()
  if (!handle) return null
  const file = await handle.getFile()
  return openEdgesFile(file, { ...options, handle })
}

/**
 * Open a `.edges` the operating system handed us — a file double-clicked in Finder.
 *
 * Returns null on the web and whenever nothing is waiting, so the boot path is identical on both
 * platforms and no caller has to ask which one it is running on.
 */
export async function openPendingOsFile(options?: {
  checkpointBefore?: ProgramDocument | null
}): Promise<OpenEdgesResult | null> {
  const handle = await documentStorage.takePendingOpenHandle()
  if (!handle) return null

  // Drain whatever else the OS queued. Selecting three files and hitting Open delivers three
  // paths, but only one program can be on screen — and anything left in the queue would surface
  // at the *next* launch as a file the coach never asked to open. The queue is last-in-first-out,
  // so the handle already taken is the most recent one; the rest are discarded deliberately.
  // Bounded, because an unbounded drain loop is exactly the shape that hangs a boot.
  for (let i = 0; i < 32; i++) {
    if (!(await documentStorage.takePendingOpenHandle())) break
  }

  const file = await handle.getFile()
  return openEdgesFile(file, { ...options, handle })
}

/**
 * Open a `.edges` handed over by the receive surface, or dropped on the landing page.
 *
 * Deliberately passes **no handle**. Nothing has been written to disk yet, so durability reads
 * honestly as a browser recovery copy until the coach chooses to keep it — the whole point of the
 * receive flow is that she sees the program before committing to anything.
 *
 * Returns null when nothing is waiting, so every entry point runs the same boot path.
 */
export async function openIncomingProgram(options?: {
  checkpointBefore?: ProgramDocument | null
}): Promise<ReceivedProgram | null> {
  const incoming = await documentStorage.takeIncomingProgram()
  if (!incoming) return null
  const file = new File([incoming.bytes as unknown as BlobPart], incoming.name)
  const result = await openEdgesFile(file, { ...options, handle: null })
  return { ...result, bytes: incoming.bytes }
}

/** Load bundled demo/sample program; optional checkpoint first. */
export async function openSampleProgram(options?: {
  checkpointBefore?: ProgramDocument | null
}): Promise<LoadedPackage> {
  if (options?.checkpointBefore) {
    await documentStorage.checkpointVersion(options.checkpointBefore, 'Before sample')
  }
  const pkg = await documentStorage.loadSampleProgramPackage()
  setPackage(pkg, { checkpointLabel: 'Sample program' })
  return pkg
}

export function scoredElementCount(doc: ProgramDocument | null | undefined): number {
  if (!doc) return 0
  return doc.events.filter((e) => e.kind === 'element' && e.element).length
}

/** Suggested `.edges` filename for the next blank program (athlete profile + design inputs). */
export function suggestedNewProgramFilename(): string {
  const profile = get(athleteProfile)
  const blank = withCapturedDesignInputs(
    createBlankProgram(blankProgramOptionsFromAthlete(profile)),
    profile,
  )
  return documentStorage.exportFilename(blank.meta?.title)
}

export async function checkpointCurrentProgram(
  program: ProgramDocument | null | undefined,
  label: string,
): Promise<void> {
  if (program) await documentStorage.checkpointVersion(program, label)
}

/**
 * Create a blank program. On Chromium, requires a save location before proceeding.
 * Returns false when the user cancels the save picker (program not created).
 */
export async function createNewProgramWithOptionalBinding(options?: {
  checkpointLabel?: string
}): Promise<boolean> {
  await checkpointCurrentProgram(get(program), options?.checkpointLabel ?? 'Before new program')

  const profile = get(athleteProfile)
  const blank = withCapturedDesignInputs(
    createBlankProgram(blankProgramOptionsFromAthlete(profile)),
    profile,
  )
  const suggestedName = documentStorage.exportFilename(blank.meta?.title)

  if (documentStorage.fsaaAvailable()) {
    for (;;) {
      const handle = await documentStorage.pickSaveFileHandle(suggestedName)
      if (!handle) return false
      const pkg = await documentStorage.workspaceLoadedPackage(blank)
      const documentId = pkg.program.documentId
      if (!documentId) throw new Error('New program is missing a document id.')
      setPackage(pkg, { checkpointLabel: 'New program' })
      await documentStorage.bindFile(documentId, handle, NEW_PROGRAM_PACK_POLICY)
      try {
        await documentStorage.writeProgramToBoundFile(pkg.program, {})
        return true
      } catch {
        /* binding remains; user can retry save via autosave */
        return true
      }
    }
  }

  setPackage(await documentStorage.workspaceLoadedPackage(blank), {
    checkpointLabel: 'New program',
  })
  return true
}

/** Write current program to its bound file after destructive edits (e.g. clear program). */
export async function saveBoundFileNow(
  doc: ProgramDocument,
  getAudioBytes: () => Promise<Uint8Array | undefined>,
  getAudioMime: () => string | undefined,
): Promise<void> {
  if (!doc.documentId) return
  const binding = await documentStorage.getFileBinding(doc.documentId)
  if (!binding) return
  const audioBytes = binding.packPolicy.embedAudio ? await getAudioBytes() : undefined
  await documentStorage.writeProgramToBoundFile(doc, {
    audioBytes,
    audioMime: getAudioMime(),
  })
}

/** Return to library — checkpoint then unload program. */
export async function returnToLibrary(checkpointLabel = 'Before library'): Promise<void> {
  await checkpointCurrentProgram(get(program), checkpointLabel)
  const { unloadPackage } = await import('./core')
  unloadPackage()
}

/** Record program in library recents after open. */
export async function recordLibraryRecent(
  pkg: import('../types').LoadedPackage,
  displayName: string,
): Promise<void> {
  const documentId = pkg.program.documentId
  if (!documentId) return
  const athleteEmbedded = Boolean(pkg.athleteProfile) || Boolean(pkg.manifest.athlete?.filename)
  let skater: string | undefined
  if (athleteEmbedded) {
    const raw = pkg.manifest.program.skater ?? pkg.program.meta?.skater
    skater = isPlaceholderSkater(raw) ? undefined : raw
  }
  try {
    await documentStorage.recordRecentOpen({
      documentId,
      displayName,
      title: pkg.manifest.program.title ?? pkg.program.meta?.title,
      skater,
      season: pkg.manifest.program.season,
      lastOpenedAt: Date.now(),
      lastModifiedAt: Date.now(),
      source: 'opened',
    })
  } catch {
    /* recents are convenience cache — never block open */
  }
}

/** Open a library row — binding, vault scan handle, vault folder lookup, then picker. */
export async function openLibraryProgramRow(
  row: LibraryProgramRef,
): Promise<OpenEdgesResult | null> {
  const { loadFileBinding } = await import('./storage/fileBindings')
  const { resolveVaultFileHandle } = await import('./library/vault')
  const binding = await loadFileBinding(row.documentId)
  let handle = binding?.handle ?? row.fileHandle ?? null
  if (!handle && row.source === 'vault' && row.displayName) {
    handle = await resolveVaultFileHandle(row.displayName, { requestPermission: true })
  }
  if (handle) {
    const file = await handle.getFile()
    return openEdgesFile(file, {
      checkpointBefore: get(program),
      handle,
      preferNewerUnsaved: true,
    })
  }
  const restored = await restoreFromRecovery(row.documentId)
  if (restored) return { pkg: restored }
  return openEdgesViaNativePicker({ checkpointBefore: get(program) })
}