/**
 * Document core — sole owner of writable `program` / `loaded` and the mutation spine.
 * @see ARCHITECTURE.md
 */

import { get, writable } from 'svelte/store'

import { applyChoreoSequenceSync } from '../engine/choreoSequence'
import { applyStepSequenceSync } from '../engine/stepSequence'
import { repairPathLegsForProgram } from '../studio/pathPlacement'
import {
  pushProgramHistory,
  redoProgram,
  resetProgramHistory,
  undoProgram,
} from '../studio/programHistory'
import {
  applyProgramContextPatch,
  syncDocumentRuleset,
  type ProgramContextPatch,
} from '../studio/rulesetResolver'
import { documentStorage } from './storage/browser'
import { runUiResets } from './resetRegistry'
import { resolveLoadedPackageAudio } from '../package/edges'
import { normalizeLoadedProgram } from '../package/normalizeProgram'
import type { LoadedPackage, ProgramDocument, ProgramSegment } from '../types'

export const program = writable<ProgramDocument | null>(null)
export const loaded = writable<LoadedPackage | null>(null)

export type PackageLoadSideEffect = (pkg: LoadedPackage) => void

const packageLoadEffects: PackageLoadSideEffect[] = []

/** Register side effects when a package replaces the loaded document (audio URL, transport, etc.). */
export function registerPackageLoadEffect(fn: PackageLoadSideEffect): () => void {
  packageLoadEffects.push(fn)
  return () => {
    const i = packageLoadEffects.indexOf(fn)
    if (i >= 0) packageLoadEffects.splice(i, 1)
  }
}

function runPackageLoadEffects(pkg: LoadedPackage): void {
  for (const fn of packageLoadEffects) {
    fn(pkg)
  }
}

export function applySequenceSync(doc: ProgramDocument): ProgramDocument {
  const synced = applyChoreoSequenceSync(applyStepSequenceSync(doc))
  return { ...synced, events: repairPathLegsForProgram(synced.events) }
}

export function updateProgram(
  mutator: (doc: ProgramDocument) => ProgramDocument,
  options?: { recordHistory?: boolean },
) {
  if (options?.recordHistory !== false) pushProgramHistory(get(program))
  program.update((doc) => {
    if (!doc) return doc
    return applySequenceSync(mutator(doc))
  })
}

export function setProgramTitle(title: string) {
  const trimmed = title.trim() || 'Untitled program'
  updateProgram(
    (doc) => ({
      ...doc,
      meta: { ...doc.meta, title: trimmed },
    }),
    { recordHistory: false },
  )
}

/** Program-wide handoff notes (`meta.notes`) — not timeline annotations. */
export function setProgramNotes(notes: string) {
  const trimmed = notes.trim()
  updateProgram(
    (doc) => ({
      ...doc,
      meta: { ...doc.meta, notes: trimmed || undefined },
    }),
    { recordHistory: false },
  )
}

/** Update program competition context; re-derives ruleset when mode is auto. */
export function updateProgramContext(patch: ProgramContextPatch) {
  updateProgram((doc) => syncDocumentRuleset(applyProgramContextPatch(doc, patch)))
}

export function setProgramSegment(segment: ProgramSegment) {
  updateProgramContext({ segment })
}

/** Snapshot before a drag gesture (rink move or timeline scrub on clip). */
export function beginSpatialEdit() {
  pushProgramHistory(get(program))
}

/** Apply undo stack to program only — Studio UI clears separately. */
export function applyDocumentUndo(): void {
  const next = undoProgram(get(program))
  if (next) program.set(applySequenceSync(next))
}

/** Apply redo stack to program only — Studio UI clears separately. */
export function applyDocumentRedo(): void {
  const next = redoProgram(get(program))
  if (next) program.set(applySequenceSync(next))
}

export async function restoreProgramVersion(doc: ProgramDocument) {
  const current = get(program)
  if (current) {
    await documentStorage.checkpointVersion(current, 'Before restore')
    resetProgramHistory()
    pushProgramHistory(current)
  }
  runUiResets()
  const prev = get(loaded)
  let basePkg = await documentStorage.workspaceLoadedPackage(structuredClone(doc))
  if (!basePkg.program.music?.audioRef) {
    basePkg = { ...basePkg, audioBlob: null, musicMissing: false }
  } else {
    basePkg = await resolveLoadedPackageAudio(basePkg)
  }
  const loadedPkg: LoadedPackage = {
    ...basePkg,
    manifest: prev?.manifest ?? basePkg.manifest,
    program: applySequenceSync(basePkg.program),
    athleteProfile: prev?.athleteProfile,
  }
  if (loadedPkg.warnings?.length === 0) delete loadedPkg.warnings

  loaded.set(loadedPkg)
  program.set(loadedPkg.program)
  runPackageLoadEffects(loadedPkg)
}

export function setPackage(
  pkg: LoadedPackage,
  options?: { checkpointLabel?: string | false },
) {
  const normalized = normalizeLoadedProgram(pkg.program)
  const loadedPkg: LoadedPackage = {
    ...pkg,
    program: normalized.program,
    warnings: [...(pkg.warnings ?? []), ...normalized.warnings],
  }
  if (loadedPkg.warnings?.length === 0) delete loadedPkg.warnings

  loaded.set(loadedPkg)
  // Clear undo/redo before the new document goes live — a subscriber firing between the two
  // could otherwise see the new document with the previous one's history still attached.
  resetProgramHistory()
  program.set(applySequenceSync(loadedPkg.program))
  runUiResets()
  runPackageLoadEffects(loadedPkg)
  if (options?.checkpointLabel !== false) {
    const label =
      options?.checkpointLabel ?? `Opened ${loadedPkg.program.meta?.title ?? 'program'}`
    void documentStorage.checkpointVersion(loadedPkg.program, label)
  }
}

/** Unload the current program and return to library / welcome shell. */
export function unloadPackage(): void {
  loaded.set(null)
  program.set(null)
  runUiResets()
  resetProgramHistory()
}
