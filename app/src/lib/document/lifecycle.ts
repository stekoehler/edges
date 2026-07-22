/**
 * Document open/boot orchestration — thin helpers for App.svelte.
 * Athlete profile and UI status callbacks stay in the shell.
 */

import { documentStorage } from './storage/browser'
import { setPackage } from './core'
import type { LoadedPackage, ProgramDocument } from '../types'

/** Restore last workspace snapshot when present. Returns true when a program was loaded. */
export async function bootFromWorkspace(): Promise<boolean> {
  const ws = await documentStorage.loadWorkspaceSnapshot()
  if (!ws?.program) return false
  setPackage(await documentStorage.workspaceLoadedPackage(ws.program, ws.audio), {
    checkpointLabel: false,
  })
  return true
}

/** Open a `.edges` file; optional checkpoint of the current document first. */
export async function openEdgesFile(
  file: File,
  options?: { checkpointBefore?: ProgramDocument | null },
): Promise<LoadedPackage> {
  if (options?.checkpointBefore) {
    await documentStorage.checkpointVersion(options.checkpointBefore, 'Before open')
  }
  const pkg = await documentStorage.loadPackageFile(file)
  setPackage(pkg, { checkpointLabel: `Opened ${file.name}` })
  return pkg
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

/** Checkpoint before replacing the document (new program, etc.). */
export async function checkpointCurrentProgram(
  program: ProgramDocument | null | undefined,
  label: string,
): Promise<void> {
  if (program) await documentStorage.checkpointVersion(program, label)
}
