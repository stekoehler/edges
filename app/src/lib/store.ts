import { get, writable } from 'svelte/store'

import { elementValue, DEFAULT_PLANNED_GOE } from './engine/score'
import {
  applyStepSequenceSync,
  assessStSqFromEvents,
  childTurnsForSequence,
  isCompileableTurnEvent,
  isCompiledStepSequence,
  isUnlinkedCompileableTurn,
  seqPrefixFromCode,
} from './engine/stepSequence'
import {
  applyChoreoSequenceSync,
  assessChSqFromMoves,
  childChoreoMovesForSequence,
  CHSQ_CODE,
  isCompileableChoreoEvent,
  isCompiledChoreoSequence,
  isUnlinkedCompileableChoreo,
} from './engine/choreoSequence'
import {
  appendBezierPoint,
  appendBezierSegment,
  appendPathDrawPoint,
  checkEndpointLink,
  clearPathForAnchor,
  collectSnapAnchorsWithOwners,
  eventLabel,
  facingAtAnchor,
  findPathOwnerEventId,
  lastSnapEventIdInDraft,
  moveEventOnRinkPreservingPaths,
  repairPathLegs,
  resyncPathEndpointPositions,
  resyncPathSegments,
  resolvePathLegTarget,
  snappedLegTarget,
  snapToAnchorsWithOwners,
  truncatePathToFirstTarget,
  updateSegmentControl,
} from './studio/pathDraw'
import { extractLegSegments } from './studio/skaterTrajectory'
import {
  clampToRink,
  eventIsPlaced,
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
import { registerUiReset } from './document/resetRegistry'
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
  registerPlacementArmHook,
} from './document/domains/placementStore'
import {
  selectedAnnotationId,
  selectedId,
  selectedMovementIds,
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
  CubicSegment,
  PathCurve,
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
  annotationMenu,
  chapterMenu,
  openAnnotationMenu,
  openChapterMenu,
  openElementMenu,
  rinkMenu,
} from './document/domains/contextMenuStore'
export {
  selectedAnnotationId,
  selectedId,
  selectedMovementIds,
} from './document/domains/selectionStore'
export { currentTime, isPlaying } from './document/domains/transportStore'
export { syncProgramIceCoverage } from './studio/syncProgramIceCoverage'
export { canRedo, canUndo } from './studio/programHistory'

export function undo() {
  pathDrawSession.set(null)
  drawMode.set(false)
  closeContextMenus()
  applyDocumentUndo()
}

export function redo() {
  pathDrawSession.set(null)
  drawMode.set(false)
  closeContextMenus()
  applyDocumentRedo()
}

export function deselectAll() {
  selectedId.set(null)
  selectedMovementIds.set([])
  selectedAnnotationId.set(null)
  closeContextMenus()
  clearBuilderReplace()
}

export function toggleMovementSelection(id: string, additive = false) {
  selectedMovementIds.update((ids) => {
    const set = new Set(additive ? ids : [])
    if (set.has(id)) set.delete(id)
    else set.add(id)
    return [...set]
  })
}

export function clearMovementSelection() {
  selectedMovementIds.set([])
}

export function compileStepSequence(
  turnEventIds: string[],
  options?: { containerId?: string; seqType?: 'StSq' | 'ChSq'; silent?: boolean },
) {
  const doc = get(program)
  if (!doc || turnEventIds.length < 2) return null

  const turns = turnEventIds
    .map((id) => doc.events.find((e) => e.id === id))
    .filter((e): e is ProgramEvent => !!e && isCompileableTurnEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)

  if (turns.length < 2) return null

  let seqPrefix: 'StSq' | 'ChSq' | 'Cho' = options?.seqType ?? 'StSq'
  let containerId = options?.containerId ?? null

  if (!containerId) {
    const refs = turns.map((t) => t.stepSequenceRef).filter(Boolean) as string[]
    if (refs.length === turns.length && new Set(refs).size === 1) {
      containerId = refs[0]
    }
  }

  if (containerId) {
    const existing = doc.events.find((e) => e.id === containerId)
    if (existing?.element?.type !== 'step_sequence') {
      containerId = null
    } else {
      if (existing.element.code) seqPrefix = seqPrefixFromCode(existing.element.code)
      const mergedIds = [
        ...new Set([
          ...turnEventIds,
          ...childTurnsForSequence(doc.events, containerId).map((t) => t.id),
        ]),
      ]
      const mergedTurns = mergedIds
        .map((id) => doc.events.find((e) => e.id === id))
        .filter((e): e is ProgramEvent => !!e && isCompileableTurnEvent(e))
        .sort((a, b) => a.time.startSec - b.time.startSec)
      if (mergedTurns.length >= 2) {
        turns.length = 0
        turns.push(...mergedTurns)
      }
    }
  }

  const assessment = assessStSqFromEvents(turns, null, seqPrefix)
  if (!assessment) return null

  const code = assessment.code

  const spanStart = turns[0].time.startSec
  const spanEnd = Math.max(
    ...turns.map((t) => t.time.startSec + (t.time.durationSec ?? 2)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const turnIdSet = new Set(turns.map((t) => t.id))

  updateProgram((d) => {
    const bv = elementValue(code, d) ?? undefined
    let events = [...d.events]

    if (containerId) {
      events = events.map((e) => {
        if (e.id !== containerId || !e.element) return e
        return {
          ...e,
          kind: 'element' as const,
          label: code,
          time: { ...e.time, startSec: spanStart, durationSec },
          entry: turns[0].entry ?? e.entry,
          exit: turns[turns.length - 1].exit ?? turns[turns.length - 1].entry ?? e.exit,
          element: {
            ...e.element,
            code,
            type: 'step_sequence',
            plannedBaseValue: bv,
            plannedGOE: e.element.plannedGOE ?? DEFAULT_PLANNED_GOE,
          },
        }
      })
    } else {
      containerId = nextEventId(events)
      const container: ProgramEvent = {
        id: containerId,
        kind: 'element',
        label: code,
        time: { startSec: spanStart, durationSec },
        entry: turns[0].entry,
        exit: turns[turns.length - 1].exit ?? turns[turns.length - 1].entry,
        element: {
          code,
          type: 'step_sequence',
          plannedBaseValue: bv,
          plannedGOE: DEFAULT_PLANNED_GOE,
        },
      }
      events.push(container)
    }

    events = events.map((e) => {
      if (e.stepSequenceRef === containerId && !turnIdSet.has(e.id)) {
        const { stepSequenceRef: _drop, ...rest } = e
        return rest
      }
      if (turnIdSet.has(e.id)) {
        return { ...e, stepSequenceRef: containerId! }
      }
      return e
    })

    return {
      ...d,
      events: events.sort((a, b) => a.time.startSec - b.time.startSec),
    }
  })

  if (containerId) {
    selectedId.set(containerId)
    clearMovementSelection()
    if (!options?.silent) {
      flashPlacementNotice(`Compiled ${code} from ${turns.length} turns`)
    }
    syncProgramIceCoverage()
  }
  return containerId
}

/** Link new movement turns into an existing compiled step sequence. */
export function addTurnsToStepSequence(containerId: string, turnEventIds: string[]): boolean {
  const doc = get(program)
  if (!doc || !turnEventIds.length) return false

  const container = doc.events.find((e) => e.id === containerId)
  if (!container || !isCompiledStepSequence(container, doc.events)) return false

  const eligible = turnEventIds.filter((id) => {
    const e = doc.events.find((ev) => ev.id === id)
    return e && isUnlinkedCompileableTurn(e)
  })
  if (!eligible.length) return false

  const existing = childTurnsForSequence(doc.events, containerId)
  const merged = [...new Set([...existing.map((t) => t.id), ...eligible])]
  if (merged.length < 2) return false

  const result = compileStepSequence(merged, { containerId, silent: true })
  if (result) {
    const code =
      get(program)?.events.find((e) => e.id === containerId)?.element?.code ?? 'StSq'
    flashPlacementNotice(
      `Added ${eligible.length} turn${eligible.length > 1 ? 's' : ''} to ${code}`,
    )
  }
  return Boolean(result)
}

export function compileChoreoSequence(
  moveEventIds: string[],
  options?: { containerId?: string; silent?: boolean },
) {
  const doc = get(program)
  if (!doc || moveEventIds.length < 2) return null

  const moves = moveEventIds
    .map((id) => doc.events.find((e) => e.id === id))
    .filter((e): e is ProgramEvent => !!e && isCompileableChoreoEvent(e))
    .sort((a, b) => a.time.startSec - b.time.startSec)

  if (moves.length < 2) return null

  let containerId = options?.containerId ?? null

  if (!containerId) {
    const refs = moves.map((m) => m.choreoSequenceRef).filter(Boolean) as string[]
    if (refs.length === moves.length && new Set(refs).size === 1) {
      containerId = refs[0]
    }
  }

  if (containerId) {
    const existing = doc.events.find((e) => e.id === containerId)
    if (existing?.element?.type !== 'choreo_sequence') {
      containerId = null
    } else {
      const mergedIds = [
        ...new Set([
          ...moveEventIds,
          ...childChoreoMovesForSequence(doc.events, containerId).map((m) => m.id),
        ]),
      ]
      const mergedMoves = mergedIds
        .map((id) => doc.events.find((e) => e.id === id))
        .filter((e): e is ProgramEvent => !!e && isCompileableChoreoEvent(e))
        .sort((a, b) => a.time.startSec - b.time.startSec)
      if (mergedMoves.length >= 2) {
        moves.length = 0
        moves.push(...mergedMoves)
      }
    }
  }

  const assessment = assessChSqFromMoves(moves)
  const code = CHSQ_CODE

  const spanStart = moves[0].time.startSec
  const spanEnd = Math.max(
    ...moves.map((m) => m.time.startSec + (m.time.durationSec ?? 2)),
  )
  const durationSec = Math.max(1.2, Math.round((spanEnd - spanStart) * 10) / 10)
  const moveIdSet = new Set(moves.map((m) => m.id))

  updateProgram((d) => {
    const bv = elementValue(code, d) ?? undefined
    let events = [...d.events]

    if (containerId) {
      events = events.map((e) => {
        if (e.id !== containerId || !e.element) return e
        return {
          ...e,
          kind: 'element' as const,
          label: code,
          time: { ...e.time, startSec: spanStart, durationSec },
          entry: moves[0].entry ?? e.entry,
          exit: moves[moves.length - 1].exit ?? moves[moves.length - 1].entry ?? e.exit,
          element: {
            ...e.element,
            code,
            type: 'choreo_sequence' as const,
            plannedBaseValue: bv,
            plannedGOE: e.element.plannedGOE ?? DEFAULT_PLANNED_GOE,
          },
        }
      })
    } else {
      containerId = nextEventId(events)
      const container: ProgramEvent = {
        id: containerId,
        kind: 'element',
        label: code,
        time: { startSec: spanStart, durationSec },
        entry: moves[0].entry,
        exit: moves[moves.length - 1].exit ?? moves[moves.length - 1].entry,
        element: {
          code,
          type: 'choreo_sequence',
          plannedBaseValue: bv,
          plannedGOE: DEFAULT_PLANNED_GOE,
        },
      }
      events.push(container)
    }

    events = events.map((e) => {
      if (e.choreoSequenceRef === containerId && !moveIdSet.has(e.id)) {
        const { choreoSequenceRef: _drop, ...rest } = e
        return rest
      }
      if (moveIdSet.has(e.id)) {
        return { ...e, choreoSequenceRef: containerId! }
      }
      return e
    })

    return {
      ...d,
      events: events.sort((a, b) => a.time.startSec - b.time.startSec),
    }
  })

  if (containerId) {
    selectedId.set(containerId)
    clearMovementSelection()
    if (!options?.silent) {
      const warn = assessment.warnings[0]
      const distinct = assessment.distinctMovements
      flashPlacementNotice(
        warn
          ? `Compiled ${code} (${moves.length} moves, ${distinct} distinct) — ${warn}`
          : `Compiled ${code} from ${moves.length} moves (${distinct} distinct)`,
      )
    }
    syncProgramIceCoverage()
  }
  return containerId
}

/** Link new choreo moves into an existing compiled ChSq container. */
export function addChoreoMovesToSequence(containerId: string, moveEventIds: string[]): boolean {
  const doc = get(program)
  if (!doc || !moveEventIds.length) return false

  const container = doc.events.find((e) => e.id === containerId)
  if (!container || !isCompiledChoreoSequence(container, doc.events)) return false

  const eligible = moveEventIds.filter((id) => {
    const e = doc.events.find((ev) => ev.id === id)
    return e && isUnlinkedCompileableChoreo(e)
  })
  if (!eligible.length) return false

  const existing = childChoreoMovesForSequence(doc.events, containerId)
  const merged = [...new Set([...existing.map((m) => m.id), ...eligible])]
  if (merged.length < 2) return false

  const result = compileChoreoSequence(merged, { containerId, silent: true })
  if (result) {
    flashPlacementNotice(
      `Added ${eligible.length} move${eligible.length > 1 ? 's' : ''} to ${CHSQ_CODE}`,
    )
  }
  return Boolean(result)
}

/** Force re-sync of all choreo_sequence containers (usually automatic on edit). */
export function refreshChoreoSequenceContainer(_sequenceId?: string) {
  updateProgram((doc) => doc)
}

/** Force re-sync of all step_sequence containers (usually automatic on edit). */
export function refreshStepSequenceContainer(_sequenceId?: string) {
  updateProgram((doc) => doc)
}

export function clearIce() {
  pathDrawSession.set(null)
  drawMode.set(false)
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
  pathDrawSession.set(null)
  drawMode.set(false)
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

export const drawMode = writable(false)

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

export interface SavedEventPath {
  pathCurve?: PathCurve
  path?: Point[]
}

export interface PathDrawSession {
  eventId: string
  /** Element the coach started drawing from (succession chain origin). */
  startEventId: string
  /** Last event anchor snapped to while extending this path. */
  lastSnapEventId: string
  eventLabel: string
  draftSegments: CubicSegment[]
  /** Per-event snapshots before draw touched them (cancel restores all). */
  savedByEventId: Record<string, SavedEventPath>
  warnings: string[]
}

/** In-progress path edit — commit with savePathDrawSession or discard with cancelPathDrawSession. */
export const pathDrawSession = writable<PathDrawSession | null>(null)

registerUiReset(() => {
  pathDrawSession.set(null)
  drawMode.set(false)
})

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
  selectedMovementIds.update((ids) => ids.filter((x) => x !== id))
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

export function addPathPoint(eventId: string, point: { x: number; y: number }) {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => {
      if (e.id !== eventId) return e
      const path = [...(e.path ?? []), point]
      return { ...e, path }
    }),
  }))
}

export function addBezierPathPoint(eventId: string, point: { x: number; y: number }) {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => {
      if (e.id !== eventId) return e
      const next = appendBezierPoint(e, point)
      return { ...e, ...next, path: undefined }
    }),
  }))
}

function snapshotEventPath(event: ProgramEvent): SavedEventPath {
  return {
    pathCurve: event.pathCurve
      ? {
          kind: event.pathCurve.kind,
          segments: event.pathCurve.segments.map((seg) => ({
            p0: { ...seg.p0 },
            p1: { ...seg.p1 },
            p2: { ...seg.p2 },
            p3: { ...seg.p3 },
          })),
        }
      : undefined,
    path: event.path ? event.path.map((p) => ({ ...p })) : undefined,
  }
}

function ensurePathDrawSnapshot(
  session: PathDrawSession,
  eventId: string,
  doc: { events: ProgramEvent[] },
): PathDrawSession {
  if (session.savedByEventId[eventId]) return session
  const event = doc.events.find((e) => e.id === eventId)
  if (!event) return session
  return {
    ...session,
    savedByEventId: { ...session.savedByEventId, [eventId]: snapshotEventPath(event) },
  }
}

export function beginPathDrawSession(eventId: string, options?: { edit?: boolean }) {
  const doc = get(program)
  if (!doc) return

  let ownerId = eventId
  let existing: import('./types').CubicSegment[] = []

  if (options?.edit) {
    const storageId = findPathOwnerEventId(eventId, doc.events)
    if (storageId) {
      ownerId = storageId
      const ownerEv = doc.events.find((e) => e.id === storageId)
      const raw = ownerEv?.pathCurve?.segments ?? []
      if (storageId === eventId) {
        existing = truncatePathToFirstTarget(eventId, raw, doc.events)
      } else if (raw.length) {
        existing = extractLegSegments(raw, storageId, eventId, doc.events)
      }
    }
  }

  const ownerEvent = doc.events.find((e) => e.id === ownerId)
  if (!ownerEvent) return

  const draftSegments = existing.length
    ? resyncPathEndpointPositions(ownerEvent, [...existing], doc.events)
    : []

  pathDrawSession.set({
    eventId: ownerId,
    startEventId: ownerId,
    lastSnapEventId: lastSnapEventIdInDraft(draftSegments, ownerId, doc.events),
    eventLabel: eventLabel(ownerEvent),
    draftSegments,
    savedByEventId: { [ownerId]: snapshotEventPath(ownerEvent) },
    warnings: [],
  })
  drawMode.set(true)
  rinkMenu.set(null)
  placementGhost.set(null)
}

export function cancelPathDrawSession() {
  const session = get(pathDrawSession)
  if (session) {
    const restoreIds = new Set(Object.keys(session.savedByEventId))
    program.update((doc) => {
      if (!doc) return doc
      return {
        ...doc,
        events: doc.events.map((e) => {
          if (!restoreIds.has(e.id)) return e
          const saved = session.savedByEventId[e.id]
          return { ...e, pathCurve: saved.pathCurve, path: saved.path }
        }),
      }
    })
  }
  pathDrawSession.set(null)
  drawMode.set(false)
}

export function savePathDrawSession() {
  const session = get(pathDrawSession)
  if (!session) {
    drawMode.set(false)
    return
  }
  updateProgram((doc) => {
    let events = doc.events
    const owner = doc.events.find((e) => e.id === session.eventId)
    if (!session.draftSegments.length) {
      events = events.map((e) =>
        e.id === session.eventId ? { ...e, pathCurve: undefined, path: undefined } : e,
      )
    } else {
      const synced =
        owner != null
          ? resyncPathEndpointPositions(owner, session.draftSegments, doc.events)
          : session.draftSegments
      const leg = truncatePathToFirstTarget(session.eventId, synced, doc.events)
      const target =
        snappedLegTarget(session.eventId, leg, doc.events) ??
        resolvePathLegTarget(session.eventId, leg, doc.events, { allowSuccessorFallback: true })
      const finalLeg =
        target && owner
          ? resyncPathEndpointPositions(owner, leg, doc.events).map((seg, i, arr) =>
              i === arr.length - 1
                ? {
                    ...seg,
                    p3: clampToRink(target.exit?.pos ?? target.entry?.pos ?? seg.p3),
                  }
                : seg,
            )
          : leg
      events = events.map((e) => {
        if (e.id !== session.eventId) return e
        if (!finalLeg.length) return { ...e, pathCurve: undefined, path: undefined }
        return {
          ...e,
          pathCurve: { kind: 'bezier' as const, segments: finalLeg },
          path: undefined,
        }
      })
    }
    return { ...doc, events: repairPathLegs(events) }
  })
  syncProgramIceCoverage()
  pathDrawSession.set(null)
  drawMode.set(false)
}

export function undoPathDrawPoint() {
  const doc = get(program)
  pathDrawSession.update((session) => {
    if (!session || !session.draftSegments.length) return session
    const draftSegments = session.draftSegments.slice(0, -1)
    const lastSnapEventId = doc
      ? lastSnapEventIdInDraft(draftSegments, session.startEventId, doc.events)
      : session.startEventId
    return { ...session, draftSegments, warnings: [], lastSnapEventId }
  })
}

export function draftPathDrawPoint(point: Point) {
  const doc = get(program)
  const initial = get(pathDrawSession)
  if (!doc || !initial) return
  let session = initial

  const event = doc.events.find((e) => e.id === session.eventId)
  if (!event) return

  const anchors = collectSnapAnchorsWithOwners(doc.events, session.eventId)
  const { point: snapped, snapped: anchor } = snapToAnchorsWithOwners(point, anchors)
  const prevOwnerId = session.eventId
  const prevDraft = session.draftSegments

  const { ownerEventId, draftSegments } = appendPathDrawPoint(
    session,
    event,
    snapped,
    anchor,
    doc.events,
  )

  if (ownerEventId !== prevOwnerId && prevDraft.length) {
    const completed = truncatePathToFirstTarget(prevOwnerId, prevDraft, doc.events)
    if (completed.length) {
      const snapSession = ensurePathDrawSnapshot(session, prevOwnerId, doc)
      if (snapSession !== session) {
        session = snapSession
        pathDrawSession.set(session)
      }
      program.update((d) => {
        if (!d) return d
        return {
          ...d,
          events: repairPathLegs(
            d.events.map((e) =>
              e.id === prevOwnerId
                ? {
                    ...e,
                    pathCurve: { kind: 'bezier' as const, segments: completed },
                    path: undefined,
                  }
                : e,
            ),
          ),
        }
      })
    }
  }

  const link = checkEndpointLink(
    session.lastSnapEventId ?? session.startEventId,
    anchor?.eventId,
    doc.events,
  )
  const warnings = link.ok || !link.message ? [] : [link.message]
  const lastSnapEventId = anchor?.eventId ?? session.lastSnapEventId

  pathDrawSession.set({
    ...session,
    eventId: ownerEventId,
    draftSegments,
    warnings,
    lastSnapEventId,
  })
}

export function updatePathDrawHandle(
  segIdx: number,
  which: 'p0' | 'p1' | 'p2' | 'p3',
  point: Point,
) {
  const doc = get(program)
  pathDrawSession.update((session) => {
    if (!session || !doc) return session
    const owner = doc.events.find((e) => e.id === session.eventId)
    const anchors = collectSnapAnchorsWithOwners(doc.events, session.eventId)
    return {
      ...session,
      draftSegments: updateSegmentControl(
        session.draftSegments,
        segIdx,
        which,
        point,
        anchors,
        owner,
        doc.events,
      ),
      warnings: [],
    }
  })
}

registerPlacementArmHook(() => cancelPathDrawSession())
