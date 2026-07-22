import { get, writable } from 'svelte/store'

import { DEFAULT_PLANNED_GOE } from './engine/score'
import {
  clearPathForAnchor,
  moveEventOnRinkPreservingPaths,
  repairPathLegs,
} from './studio/pathDraw'
import {
  inferEventFromPlacement,
  nextEventId,
  type BuilderMode,
} from './studio/placement'
import { documentStorage } from './document/storage/browser'
import { checkpointCurrentProgram } from './document/lifecycle'
import { canRedo, canUndo } from './studio/programHistory'
import {
  applyDocumentRedo,
  applyDocumentUndo,
  applySequenceSync,
  beginSpatialEdit,
  loaded,
  program,
  registerPackageLoadEffect,
  restoreProgramVersion,
  setPackage,
  setProgramSegment,
  setProgramTitle,
  updateProgram,
  updateProgramContext,
} from './document/core'
import {
  athleteProfile,
  ensureAthleteProfile,
  glideSpeedMps,
} from './document/domains/athleteStore'
import {
  chapterMenu,
  closeContextMenus,
  rinkMenu,
} from './document/domains/contextMenuStore'
import {
  clearBuilderReplace,
  clearPlacement,
  flashPlacementNotice,
  flashTimelineNotice,
  builderReplaceTargetId,
  placementGhost,
} from './document/domains/placementStore'
import { clearPathDrawState } from './document/domains/pathDrawStore'
import {
  clearMovementSelection,
  removeMovementSelection,
  selectedAnnotationId,
  selectedId,
  toggleMovementSelection,
} from './document/domains/selectionStore'
import { currentTime } from './document/domains/transportStore'
import { canvasZoom } from './studio/canvasView'
import {
  analyzeEventTimelinePlacement,
  formatTimelineIssues,
  partitionPlacementIssues,
} from './studio/pathTimeConflict'
import { syncProgramIceCoverage } from './studio/syncProgramIceCoverage'
import { setStudioConfig, studioConfig, type StudioConfig } from './studio/studioConfig'
import {
  initStudioTheme,
  resetStudioThemePrefs,
  setStudioThemePrefs,
  studioTheme,
  type StudioThemePrefs,
  type StudioThemeState,
} from './studio/studioTheme'
import { snapSecToBeat } from './music/beatMap'
import { createBlankProgram, blankProgramOptionsFromAthlete } from './package/programFactory'
import type { ProgramSegment } from './types'
import type {
  Point,
  ProgramDocument,
  ProgramEvent,
  ProtocolPlanItem,
} from './types'

export {
  applySequenceSync,
  beginSpatialEdit,
  loaded,
  program,
  restoreProgramVersion,
  setPackage,
  setProgramSegment,
  setProgramTitle,
  updateProgram,
  updateProgramContext,
} from './document/core'
export {
  addRosterEntry,
  athleteProfile,
  cycleRosterEntry,
  disableRosterEntry,
  ensureAthleteProfile,
  glideSpeedMps,
  importAthleteProfile,
  loadAthleteProfile,
  removeRosterEntry,
  setAthleteProfile,
  setRosterLandRate,
  setRosterSuccessRate,
  syncProgramCategoryFromAthlete,
  toggleRosterCode,
  toggleRosterKnown,
} from './document/domains/athleteStore'
export {
  activeChapter,
  activeChapterId,
  addChapter,
  chapterCreateDialog,
  clearChapterFilter,
  closeChapterCreateDialog,
  deleteChapter,
  openChapterCreateDialog,
  renameChapter,
  setActiveChapter,
  toggleActiveChapter,
  updateChapter,
} from './document/domains/chapterUiStore'
export {
  copyEvent,
  duplicateEvent,
  eventClipboard,
  pasteEvent,
  pasteRinkAnchor,
} from './document/domains/clipboardStore'
export {
  attachMusic,
  audioUrl,
  clearMusic,
  getLoadedAudioBytes,
  getLoadedAudioMime,
  musicNotice,
} from './document/domains/musicStore'
export {
  addAnnotation,
  deleteAnnotation,
  updateAnnotation,
} from './document/domains/annotationStore'
export {
  applyBuilderToSelected,
  armBuilderReplace,
  armPlacement,
  beginPlaceExistingEvent,
  beginPlacementGhost,
  builderPreview,
  builderReplaceTargetId,
  clearBuilderReplace,
  clearPlacement,
  commitPlacementGhost,
  movePlacementGhost,
  nextInsertSec,
  pendingPlacement,
  placeElementAt,
  placementGhost,
  placementNotice,
  placementPhysicsHint,
  reportTimelinePlacementFeedback,
  setBuilderPreview,
  timelineNotice,
  type BuilderReplaceTab,
  flashPlacementNotice,
  flashTimelineNotice,
} from './document/domains/placementStore'
export {
  addBezierPathPoint,
  addPathPoint,
  beginPathDrawSession,
  cancelPathDrawSession,
  draftPathDrawPoint,
  drawMode,
  pathDrawSession,
  savePathDrawSession,
  undoPathDrawPoint,
  updatePathDrawHandle,
  type PathDrawSession,
  type SavedEventPath,
} from './document/domains/pathDrawStore'
export {
  addChoreoMovesToSequence,
  addTurnsToStepSequence,
  compileChoreoSequence,
  compileStepSequence,
  refreshChoreoSequenceContainer,
  refreshStepSequenceContainer,
} from './document/domains/sequenceCompileStore'
export {
  annotationMenu,
  chapterMenu,
  openAnnotationMenu,
  openChapterMenu,
  openElementMenu,
  rinkMenu,
} from './document/domains/contextMenuStore'
export {
  clearMovementSelection,
  movementSelect,
  selectedAnnotationId,
  selectedId,
  shiftExtendMovementSelection,
  toggleMovementSelection,
} from './document/domains/selectionStore'
export { currentTime, isPlaying } from './document/domains/transportStore'
export { syncProgramIceCoverage } from './studio/syncProgramIceCoverage'
export { canRedo, canUndo } from './studio/programHistory'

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

export function clearIce() {
  clearPathDrawState()
  clearPlacement()
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => ({
      ...e,
      entry: undefined,
      exit: undefined,
      path: undefined,
      pathCurve: undefined,
    })),
  }))
  selectedId.set(null)
  rinkMenu.set(null)
  chapterMenu.set(null)
}

/** @deprecated use clearIce */
export const clearCanvas = clearIce

/** Remove all events and wipe the protocol sheet. */
export function clearProgram() {
  clearPathDrawState()
  clearPlacement()
  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'Untitled program' },
    protocolPlan: undefined,
    events: [],
    chapters: undefined,
  }))
  selectedId.set(null)
  rinkMenu.set(null)
  chapterMenu.set(null)
}

export function restorePlanItem(itemId: string): string | null {
  let newId: string | null = null
  updateProgram((doc) => {
    const item = doc.protocolPlan?.items.find((i) => i.id === itemId)
    if (!item) return doc

    const id = doc.events.some((e) => e.id === item.id) ? nextEventId(doc.events) : item.id
    newId = id
    const mode =
      item.elementType === 'spin'
        ? 'spin'
        : item.elementType?.includes('jump')
          ? 'jump'
          : 'step'
    const inferred = inferEventFromPlacement(item.code, mode)
    const event: ProgramEvent = {
      id,
      kind: 'element',
      label: item.label ?? item.code,
      time: { startSec: item.startSec, durationSec: 1.6 },
      element: {
        code: item.code,
        type: item.elementType ?? inferred.element?.type,
        plannedGOE: item.plannedGOE ?? DEFAULT_PLANNED_GOE,
        plannedBaseValue: item.plannedBaseValue,
      },
    }
    const events = [...doc.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    const items = doc.protocolPlan!.items.filter((i) => i.id !== itemId)
    return {
      ...doc,
      events,
      protocolPlan: items.length ? { items } : undefined,
    }
  })
  if (newId) selectedId.set(newId)
  return newId
}

export {
  initStudioTheme,
  resetStudioThemePrefs,
  setStudioConfig,
  setStudioThemePrefs,
  studioConfig,
  studioTheme,
  type StudioConfig,
  type StudioThemePrefs,
  type StudioThemeState,
}

registerPackageLoadEffect(() => {
  canvasZoom.set(1)
})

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

export function updateEvent(id: string, patch: Partial<ProgramEvent>) {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events
      .map((e) => (e.id === id ? { ...e, ...patch } : e))
      .sort((a, b) => a.time.startSec - b.time.startSec),
  }))
}

export function updateElement(id: string, patch: Partial<NonNullable<ProgramEvent['element']>>) {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => {
      if (e.id !== id || !e.element) return e
      return { ...e, element: { ...e.element, ...patch } }
    }),
  }))
}

/** Movement-lane turn code edit — triggers step-sequence auto-sync when linked. */
export function updateTurnCode(id: string, code: string) {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => {
      if (e.id !== id) return e
      return {
        ...e,
        label: code,
        element: e.element
          ? { ...e.element, code }
          : { code, type: 'step_turn' as const },
      }
    }),
  }))
}

export function moveEventStart(
  id: string,
  startSec: number,
  options?: { recordHistory?: boolean; silent?: boolean },
): boolean {
  const doc = get(program)
  if (!doc) return false
  const event = doc.events.find((e) => e.id === id)
  if (!event) return false
  const dur = event.time.durationSec ?? 1.6
  const max = doc.music.durationSec
  const latestStart = Math.max(0, max - dur)
  let t = Math.round(Math.max(0, Math.min(latestStart, startSec)) * 10) / 10
  if (get(studioConfig).snapToBeat && doc.music.beatMap?.length) {
    t = Math.round(snapSecToBeat(t, doc.music.beatMap) * 10) / 10
    t = Math.max(0, Math.min(latestStart, t))
  }

  if (Math.abs(t - event.time.startSec) < 0.05) return true

  const issues = analyzeEventTimelinePlacement(doc.events, id, t, dur, get(glideSpeedMps))
  const { warnings, blocked } = partitionPlacementIssues(
    issues,
    get(studioConfig).blockPathTimeOverlap,
  )

  if (blocked.length) {
    if (!options?.silent) {
      flashTimelineNotice(formatTimelineIssues(blocked))
    }
    return false
  }

  updateProgram(
    (doc) => {
      const events = doc.events
        .map((e) => (e.id === id ? { ...e, time: { ...e.time, startSec: t } } : e))
        .sort((a, b) => a.time.startSec - b.time.startSec)
      return { ...doc, events }
    },
    options,
  )

  if (warnings.length && !options?.silent) {
    flashTimelineNotice(formatTimelineIssues(warnings))
  }
  syncProgramIceCoverage()
  return true
}

/** Reposition an event on the rink; updates only path legs snapped to moved anchors. */
export function moveEventOnRink(id: string, anchorPos: Point, options?: { recordHistory?: boolean }) {
  updateProgram(
    (doc) => ({
      ...doc,
      events: moveEventOnRinkPreservingPaths(doc.events, id, anchorPos),
    }),
    options,
  )
}

/** Refresh persisted ice-coverage snapshot after a rink drag gesture. */
export function finishRinkElementDrag() {
  syncProgramIceCoverage()
}

export function deleteEvent(id: string) {
  updateProgram((doc) => {
    const victim = doc.events.find((e) => e.id === id)
    let events = doc.events.filter((e) => e.id !== id)
    if (victim?.element?.type === 'step_sequence') {
      events = events.map((e) => {
        if (e.stepSequenceRef !== id) return e
        const { stepSequenceRef: _drop, ...rest } = e
        return rest
      })
    }
    if (victim?.element?.type === 'choreo_sequence') {
      events = events.map((e) => {
        if (e.choreoSequenceRef !== id) return e
        const { choreoSequenceRef: _drop, ...rest } = e
        return rest
      })
    }
    return { ...doc, events }
  })
  if (get(selectedId) === id) selectedId.set(null)
  if (get(builderReplaceTargetId) === id) clearBuilderReplace()
  removeMovementSelection(id)
  rinkMenu.set(null)
  syncProgramIceCoverage()
}

export function clearEventPath(id: string) {
  updateProgram((doc) => ({
    ...doc,
    events: repairPathLegs(clearPathForAnchor(doc.events, id)),
  }))
}

export function moveEventToPlayhead(id: string) {
  moveEventStart(id, get(currentTime))
}
