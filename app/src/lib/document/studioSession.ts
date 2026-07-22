/**
 * Studio session actions — undo/redo UI clears and deselect-all orchestration.
 * Document spine stays in core.ts.
 */

import { get } from 'svelte/store'

import { canvasZoom } from '../studio/canvasView'
import { canRedo, canUndo } from '../studio/programHistory'
import { createBlankProgram, blankProgramOptionsFromAthlete } from '../package/programFactory'
import {
  applyDocumentRedo,
  applyDocumentUndo,
  program,
  registerPackageLoadEffect,
  setPackage,
} from './core'
import { athleteProfile, ensureAthleteProfile } from './domains/athleteStore'
import { closeContextMenus } from './domains/contextMenuStore'
import { clearPathDrawState } from './domains/pathDrawStore'
import { clearBuilderReplace } from './domains/placementStore'
import {
  clearMovementSelection,
  selectedAnnotationId,
  selectedId,
} from './domains/selectionStore'
import { checkpointCurrentProgram } from './lifecycle'
import { documentStorage } from './storage/browser'

registerPackageLoadEffect(() => {
  canvasZoom.set(1)
})

export function undo() {
  clearPathDrawState()
  closeContextMenus()
  applyDocumentUndo()
}

export function redo() {
  clearPathDrawState()
  closeContextMenus()
  applyDocumentRedo()
}

export function deselectAll() {
  selectedId.set(null)
  clearMovementSelection()
  selectedAnnotationId.set(null)
  closeContextMenus()
  clearBuilderReplace()
}

export async function createNewProgram(options?: { checkpointLabel?: string }) {
  await checkpointCurrentProgram(
    get(program),
    options?.checkpointLabel ?? 'Before new program',
  )
  const profile = get(athleteProfile)
  const blank = createBlankProgram(blankProgramOptionsFromAthlete(profile))
  setPackage(await documentStorage.workspaceLoadedPackage(blank), {
    checkpointLabel: 'New program',
  })
  await ensureAthleteProfile()
}

export { canRedo, canUndo }
