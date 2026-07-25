/**
 * Studio session actions — undo/redo UI clears and deselect-all orchestration.
 * Document spine stays in core.ts.
 */

import { get } from 'svelte/store'

import { canvasZoom } from '../studio/canvasView'
import { canRedo, canUndo } from '../studio/programHistory'
import { withCapturedDesignInputs } from '../studio/designInputs'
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
import {
  cancelPathDrawSession,
  clearPathDrawState,
  pathDrawSession,
} from './domains/pathDrawStore'
import { clearBuilderReplace, clearPlacement } from './domains/placementStore'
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

function endPathDrawForDocumentHistory() {
  if (get(pathDrawSession)) cancelPathDrawSession()
  else clearPathDrawState()
}

function clearSelectionAfterDocumentHistory() {
  selectedId.set(null)
  clearMovementSelection()
  selectedAnnotationId.set(null)
}

export function undo() {
  endPathDrawForDocumentHistory()
  closeContextMenus()
  clearPlacement()
  applyDocumentUndo()
  clearSelectionAfterDocumentHistory()
}

export function redo() {
  endPathDrawForDocumentHistory()
  closeContextMenus()
  clearPlacement()
  applyDocumentRedo()
  clearSelectionAfterDocumentHistory()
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
  const blank = withCapturedDesignInputs(
    createBlankProgram(blankProgramOptionsFromAthlete(profile)),
    profile,
  )
  setPackage(await documentStorage.workspaceLoadedPackage(blank), {
    checkpointLabel: 'New program',
  })
  await ensureAthleteProfile()
}

export { canRedo, canUndo }
