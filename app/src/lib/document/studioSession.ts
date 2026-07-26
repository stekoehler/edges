/**
 * Studio session actions — undo/redo UI clears and deselect-all orchestration.
 * Document spine stays in core.ts.
 */

import { get } from 'svelte/store'

import { canvasZoom } from '../studio/canvasView'
import { canRedo, canUndo } from '../studio/programHistory'
import {
  applyDocumentRedo,
  applyDocumentUndo,
  registerPackageLoadEffect,
} from './core'
import { ensureAthleteProfile } from './domains/athleteStore'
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
import { createNewProgramWithOptionalBinding } from './lifecycle'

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
  const created = await createNewProgramWithOptionalBinding(options)
  if (!created) return
  await ensureAthleteProfile()
}

export { canRedo, canUndo }
