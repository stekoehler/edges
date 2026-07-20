import { derived, get, writable } from 'svelte/store'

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
  findUnplacedEventForPayload,
  inferEventFromPlacement,
  nextEventId,
  placePayloadOnEvent,
  placementPayloadFromEvent,
  resolveStagingPosition,
  type BuilderMode,
  type PlacementPayload,
} from './studio/placement'
import { canArmBuilderReplace } from './studio/designEditGrammar'
import { rosterFilterForEvent } from './studio/rosterCandidates'
import {
  formatPlacementHint,
  placementAfterEventHint,
  priorEventForInsert,
  resolvePlacementStartSec,
} from './studio/placementTiming'
import { analyzePlacementPhysics, type PlacementPhysicsHint } from './studio/placementPhysics'
import {
  cloneEventAt,
  duplicateOffsetPos,
  duplicateStartSec,
} from './studio/eventEditor'
import { checkpointVersion } from './studio/documentAutosave'
import {
  canRedo,
  canUndo,
  pushProgramHistory,
  redoProgram,
  resetProgramHistory,
  undoProgram,
} from './studio/programHistory'
import { canvasZoom } from './studio/canvasView'
import { resolveGlideSpeedMps } from './studio/glideSpeed'
import { resolveComplianceCategory } from './studio/ageGroupResolver'
import {
  buildIceCoverageSnapshot,
  computeIceCoverage,
} from './studio/iceCoverage'
import {
  analyzeEventTimelinePlacement,
  formatTimelineIssues,
  partitionPlacementIssues,
} from './studio/pathTimeConflict'
import { setStudioConfig, studioConfig, type StudioConfig } from './studio/studioConfig'
import {
  initStudioTheme,
  resetStudioThemePrefs,
  setStudioThemePrefs,
  studioTheme,
  type StudioThemePrefs,
  type StudioThemeState,
} from './studio/studioTheme'
import {
  clampChapter,
  defaultChapterEnd,
  findChapter,
  nextChapterId,
  resolveChapterLabel,
  sortChapters,
} from './studio/chapters'
import { grantConsent } from './governance/consent'
import { personalizationAllowed } from './governance/featureGate'
import { attachMusicToProgram } from './music/attachMusic'
import { cacheAudioBlob } from './music/audioCache'
import { snapSecToBeat } from './music/beatMap'
import {
  audioBytesFromBlob,
  mimeFromLoadedAudio,
  workspaceLoadedPackage,
} from './package/edges'
import { createBlankProgram, blankProgramOptionsFromAthlete } from './package/programFactory'
import {
  applyProgramContextPatch,
  deriveRulesetProfile,
  normalizeProgramSegment,
  readProgramContext,
  rulesetModeForDocument,
  suggestedSegmentForCategory,
  syncDocumentRuleset,
  type ProgramContextPatch,
} from './studio/rulesetResolver'
import type { ProgramSegment } from './types'
import {
  ANNOTATION_MIN_DURATION_SEC,
  annotationAtSec,
  DEFAULT_ANNOTATION_ROLE,
  nextAnnotationId,
} from './studio/annotations'
import { normalizeAthleteProfile, normalizeImportedAthleteProfile, type AthleteProfile, type RosterEntry } from './types-athlete'
import {
  nextJumpRosterAfterSuccessRate,
  nextRosterAfterSuccessRate,
  toggleJumpRosterKnown,
  toggleRosterEntryKnown,
} from './studio/jumpRoster'
import { resolveDefaultSuccessRate } from './studio/rosterSuccess'
import type {
  Annotation,
  CubicSegment,
  LoadedPackage,
  PathCurve,
  Point,
  ProgramChapter,
  ProgramDocument,
  ProgramEvent,
  ProtocolPlanItem,
} from './types'

export { canRedo, canUndo } from './studio/programHistory'

function applySequenceSync(doc: ProgramDocument): ProgramDocument {
  const synced = applyChoreoSequenceSync(applyStepSequenceSync(doc))
  return { ...synced, events: repairPathLegs(synced.events) }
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

export function undo() {
  pathDrawSession.set(null)
  drawMode.set(false)
  rinkMenu.set(null)
  chapterMenu.set(null)
  annotationMenu.set(null)
  const next = undoProgram(get(program))
  if (next) program.set(applySequenceSync(next))
}

export function redo() {
  pathDrawSession.set(null)
  drawMode.set(false)
  rinkMenu.set(null)
  chapterMenu.set(null)
  annotationMenu.set(null)
  const next = redoProgram(get(program))
  if (next) program.set(applySequenceSync(next))
}

export function openElementMenu(opts: {
  clientX: number
  clientY: number
  rinkPos: Point
  targetEventId?: string | null
  /** When opened from a timeline path clip — shown in menu header. */
  pathLegLabel?: string
}) {
  chapterMenu.set(null)
  annotationMenu.set(null)
  pasteRinkAnchor.set(opts.rinkPos)
  if (opts.targetEventId) selectedId.set(opts.targetEventId)
  rinkMenu.set(opts)
}

export function openChapterMenu(opts: {
  clientX: number
  clientY: number
  chapterId: string
}) {
  rinkMenu.set(null)
  annotationMenu.set(null)
  chapterMenu.set(opts)
}

export function openAnnotationMenu(opts: {
  clientX: number
  clientY: number
  annotationId: string
}) {
  rinkMenu.set(null)
  chapterMenu.set(null)
  selectedId.set(null)
  selectedAnnotationId.set(opts.annotationId)
  annotationMenu.set(opts)
}

export function updateAnnotation(
  id: string,
  patch: Partial<Pick<Annotation, 'role' | 'body' | 'mediaRef'>> & {
    atSec?: number
    endSec?: number
    durationSec?: number
    eventId?: string | null
    pos?: Point | null
  },
  options?: { recordHistory?: boolean },
) {
  updateProgram(
    (doc) => {
      const annotations = doc.annotations ?? []
      const idx = annotations.findIndex((a) => a.id === id)
      if (idx < 0) return doc
      const current = annotations[idx]
      const nextAnchor = { ...current.anchor }
      if (patch.atSec != null) nextAnchor.atSec = patch.atSec
      if (patch.durationSec != null) {
        nextAnchor.durationSec = Math.max(ANNOTATION_MIN_DURATION_SEC, patch.durationSec)
      }
      if (patch.endSec != null) {
        const start = nextAnchor.atSec ?? annotationAtSec(current, doc.events, doc.music.phrases)
        nextAnchor.durationSec = Math.max(ANNOTATION_MIN_DURATION_SEC, patch.endSec - start)
      }
      if (patch.eventId !== undefined) {
        if (patch.eventId) nextAnchor.eventId = patch.eventId
        else delete nextAnchor.eventId
      }
      if (patch.pos !== undefined) {
        if (patch.pos) nextAnchor.pos = patch.pos
        else delete nextAnchor.pos
      }
      const next: Annotation = {
        ...current,
        ...(patch.role != null ? { role: patch.role } : {}),
        ...(patch.body != null ? { body: patch.body } : {}),
        ...(patch.mediaRef != null ? { mediaRef: patch.mediaRef } : {}),
        anchor: nextAnchor,
      }
      const copy = [...annotations]
      copy[idx] = next
      return { ...doc, annotations: copy }
    },
    options,
  )
}

export function addAnnotation(opts?: {
  atSec?: number
  eventId?: string
  pos?: Point
  role?: string
  body?: string
}): string {
  let newId = ''
  updateProgram((doc) => {
    const annotations = doc.annotations ?? []
    newId = nextAnnotationId(annotations)
    const atSec = opts?.atSec ?? get(currentTime)
    const anchor: Annotation['anchor'] = { atSec }
    if (opts?.eventId) anchor.eventId = opts.eventId
    if (opts?.pos) anchor.pos = opts.pos
    const ann: Annotation = {
      id: newId,
      role: opts?.role ?? DEFAULT_ANNOTATION_ROLE,
      body: opts?.body ?? '',
      anchor,
    }
    return { ...doc, annotations: [...annotations, ann] }
  })
  selectedId.set(null)
  selectedAnnotationId.set(newId)
  return newId
}

export function deleteAnnotation(id: string) {
  updateProgram((doc) => ({
    ...doc,
    annotations: (doc.annotations ?? []).filter((a) => a.id !== id),
  }))
  if (get(selectedAnnotationId) === id) selectedAnnotationId.set(null)
  annotationMenu.set(null)
}

export function deselectAll() {
  selectedId.set(null)
  selectedMovementIds.set([])
  selectedAnnotationId.set(null)
  rinkMenu.set(null)
  chapterMenu.set(null)
  annotationMenu.set(null)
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

export const loaded = writable<LoadedPackage | null>(null)
export const program = writable<ProgramDocument | null>(null)
export const athleteProfile = writable<AthleteProfile | null>(null)

export const glideSpeedMps = derived(athleteProfile, ($p) => resolveGlideSpeedMps($p))
export const audioUrl = writable<string | null>(null)
export const musicNotice = writable<string | null>(null)
export const currentTime = writable(0)
export const placementNotice = writable<string | null>(null)
export const timelineNotice = writable<string | null>(null)
export const selectedId = writable<string | null>(null)
/** Shift-selected movement-lane clips for step-sequence compile. */
export const selectedMovementIds = writable<string[]>([])
export const drawMode = writable(false)
export const isPlaying = writable(false)

/** Active chapter filter — null shows the full program. */
export const activeChapterId = writable<string | null>(null)

export const activeChapter = derived(
  [program, activeChapterId],
  ([$program, $id]) => findChapter($program?.chapters, $id),
)

/** Preview where the next rink placement will land (smart append / playhead override). */
export const nextInsertSec = derived(
  [program, currentTime, activeChapter],
  ([$program, $playhead, $chapter]) => {
    if (!$program) return 0
    return resolvePlacementStartSec($program.events, $playhead, 1.6, {
      chapter: $chapter,
      musicDurationSec: $program.music.durationSec,
    })
  },
)

let placementNoticeTimer: ReturnType<typeof setTimeout> | undefined

export function flashPlacementNotice(text: string, ms = 5000) {
  placementNotice.set(text)
  if (placementNoticeTimer) clearTimeout(placementNoticeTimer)
  placementNoticeTimer = setTimeout(() => {
    placementNotice.set(null)
    placementNoticeTimer = undefined
  }, ms)
}

let timelineNoticeTimer: ReturnType<typeof setTimeout> | undefined

export function flashTimelineNotice(text: string, ms = 5000) {
  timelineNotice.set(text)
  if (timelineNoticeTimer) clearTimeout(timelineNoticeTimer)
  timelineNoticeTimer = setTimeout(() => {
    timelineNotice.set(null)
    timelineNoticeTimer = undefined
  }, ms)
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

export function syncProgramIceCoverage() {
  const doc = get(program)
  if (!doc) return
  const result = doc.events.length
    ? computeIceCoverage(doc.events, { speedMps: get(glideSpeedMps) })
    : null
  updateProgram(
    (d) => ({
      ...d,
      meta: {
        ...d.meta,
        analytics: result
          ? { ...d.meta?.analytics, iceCoverage: buildIceCoverageSnapshot(result) }
          : { ...d.meta?.analytics, iceCoverage: undefined },
      },
    }),
    { recordHistory: false },
  )
}

/** Code built in the design bar — available for place / drag / context menu. */
export const builderPreview = writable<PlacementPayload | null>(null)

/** Event id pinned for builder Replace handoff from the Edit pane. */
export const builderReplaceTargetId = writable<string | null>(null)

export type BuilderReplaceTab = 'jump' | 'spin' | 'step' | 'theatrical'

function suggestBuilderTabForReplace(event: ProgramEvent): BuilderReplaceTab {
  if (event.kind === 'choreo' || event.kind === 'pose' || event.kind === 'theatrical') {
    return 'theatrical'
  }
  return rosterFilterForEvent(event)
}

export function clearBuilderReplace() {
  builderReplaceTargetId.set(null)
}

/** Arm cross-type replace; returns suggested builder tab or null when blocked. */
export function armBuilderReplace(eventId: string): BuilderReplaceTab | null {
  const doc = get(program)
  const event = doc?.events.find((e) => e.id === eventId)
  if (!doc || !event) return null
  if (!canArmBuilderReplace(doc, event)) return null
  builderReplaceTargetId.set(eventId)
  selectedId.set(eventId)
  return suggestBuilderTabForReplace(event)
}

selectedId.subscribe((id) => {
  const target = get(builderReplaceTargetId)
  if (target && id !== target) builderReplaceTargetId.set(null)
})

program.subscribe((doc) => {
  const target = get(builderReplaceTargetId)
  if (!target || !doc) return
  if (!doc.events.some((e) => e.id === target)) clearBuilderReplace()
})

/** Armed placement: next rink click places this element. @deprecated use placementGhost */
export const pendingPlacement = writable<PlacementPayload | null>(null)

/** Highlighted element being dragged onto the rink before commit. */
export const placementGhost = writable<{
  payload?: PlacementPayload
  existingEventId?: string
  pos: Point
} | null>(null)

/** Physics-based hint for the armed placement ghost or builder preview. */
export const placementPhysicsHint = derived(
  [program, placementGhost, builderPreview, nextInsertSec],
  ([$program, $ghost, $preview, $insertSec]): PlacementPhysicsHint | null => {
    if (!$program) return null
    const payload = $ghost?.payload ?? $preview
    if (!payload) return null
    const prior = priorEventForInsert($program.events, $insertSec)
    return analyzePlacementPhysics(prior, payload)
  },
)

/** Right-click menu anchor on the rink (viewport coords + rink meters). */
export const rinkMenu = writable<{
  clientX: number
  clientY: number
  rinkPos: Point
  targetEventId?: string | null
} | null>(null)

/** Right-click menu for timeline chapters. */
export const chapterMenu = writable<{
  clientX: number
  clientY: number
  chapterId: string
} | null>(null)

/** Right-click menu for coach annotations (Notes track). */
export const annotationMenu = writable<{
  clientX: number
  clientY: number
  annotationId: string
} | null>(null)

export const selectedAnnotationId = writable<string | null>(null)

/** Default rink position for paste (updated on context menu). */
export const pasteRinkAnchor = writable<Point>({ x: 0, y: 0 })

/** Copied event for paste (deep clone without reusing id). */
export const eventClipboard = writable<ProgramEvent | null>(null)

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

function resetStudioUiState() {
  selectedId.set(null)
  selectedMovementIds.set([])
  selectedAnnotationId.set(null)
  pendingPlacement.set(null)
  builderPreview.set(null)
  clearBuilderReplace()
  rinkMenu.set(null)
  chapterMenu.set(null)
  annotationMenu.set(null)
  placementGhost.set(null)
  pathDrawSession.set(null)
  drawMode.set(false)
  activeChapterId.set(null)
}

export async function restoreProgramVersion(doc: ProgramDocument) {
  const current = get(program)
  if (current) {
    await checkpointVersion(current, 'Before restore')
    resetProgramHistory()
    pushProgramHistory(current)
  }
  resetStudioUiState()
  loaded.update((l) => (l ? { ...l, program: structuredClone(doc) } : l))
  program.set(applySequenceSync(structuredClone(doc)))
}

export function setPackage(
  pkg: LoadedPackage,
  options?: { checkpointLabel?: string | false },
) {
  loaded.set(pkg)
  program.set(applySequenceSync(pkg.program))
  audioUrl.update((old) => {
    if (old) URL.revokeObjectURL(old)
    return pkg.audioBlob ? URL.createObjectURL(pkg.audioBlob) : null
  })
  musicNotice.set(
    pkg.musicMissing
      ? 'Music not bundled — import or re-link audio'
      : null,
  )
  currentTime.set(0)
  isPlaying.set(false)
  resetStudioUiState()
  resetProgramHistory()
  canvasZoom.set(1)
  if (options?.checkpointLabel !== false) {
    const label =
      options?.checkpointLabel ?? `Opened ${pkg.program.meta?.title ?? 'program'}`
    void checkpointVersion(pkg.program, label)
  }
}

/** Replace current document with a blank program (checkpoint when replacing). */
export async function createNewProgram(options?: { checkpointLabel?: string }) {
  const current = get(program)
  if (current) {
    await checkpointVersion(current, options?.checkpointLabel ?? 'Before new program')
  }
  const profile = get(athleteProfile)
  const blank = createBlankProgram(blankProgramOptionsFromAthlete(profile))
  setPackage(await workspaceLoadedPackage(blank), { checkpointLabel: 'New program' })
  await ensureAthleteProfile()
}

export async function attachMusic(file: File): Promise<void> {
  const doc = get(program)
  if (!doc) throw new Error('No program loaded')
  const attached = await attachMusicToProgram(doc, file)
  await cacheAudioBlob(attached.audioRef, attached.blob, attached.mime, attached.sourceLabel)
  const pkg: LoadedPackage = {
    manifest: get(loaded)?.manifest ?? {
      packageVersion: '1.0',
      format: 'edges',
      createdUtc: new Date().toISOString(),
      program: {
        filename: 'program.json',
        formatVersion: doc.formatVersion,
        title: doc.meta?.title,
      },
      assets: [],
    },
    program: attached.program,
    audioBlob: attached.blob,
    musicMissing: false,
  }
  setPackage(pkg, { checkpointLabel: `Attached ${file.name}` })
}

export async function clearMusic(): Promise<void> {
  const doc = get(program)
  if (!doc) return
  const durationSec = doc.music.durationSec
  updateProgram(
    (d) => ({
      ...d,
      music: {
        durationSec,
        beatMap: d.music.beatMap,
        phrases: d.music.phrases,
      },
    }),
    { recordHistory: true },
  )
  const cleared = get(program)
  if (!cleared) return
  const pkg = await workspaceLoadedPackage(cleared)
  setPackage(pkg, { checkpointLabel: 'Removed music' })
}

export function getLoadedAudioBytes(): Promise<Uint8Array | undefined> {
  const blob = get(loaded)?.audioBlob
  if (!blob) return Promise.resolve(undefined)
  return audioBytesFromBlob(blob)
}

export function getLoadedAudioMime(): string {
  return mimeFromLoadedAudio(get(loaded)?.audioBlob)
}

export function setActiveChapter(id: string | null) {
  activeChapterId.set(id)
}

export function toggleActiveChapter(id: string) {
  activeChapterId.update((cur) => (cur === id ? null : id))
}

export function clearChapterFilter() {
  activeChapterId.set(null)
}

export const chapterCreateDialog = writable<{
  clientX: number
  clientY: number
  startSec: number
  endSec: number
  defaultLabel: string
} | null>(null)

export function openChapterCreateDialog(anchor: { clientX: number; clientY: number }) {
  const doc = get(program)
  if (!doc) return
  const chapters = doc.chapters ?? []
  const startSec = get(currentTime)
  chapterCreateDialog.set({
    clientX: anchor.clientX,
    clientY: anchor.clientY,
    startSec,
    endSec: defaultChapterEnd(chapters, startSec, doc.music.durationSec),
    defaultLabel: resolveChapterLabel(chapters),
  })
}

export function closeChapterCreateDialog() {
  chapterCreateDialog.set(null)
}

export function addChapter(opts?: { label?: string; startSec?: number; endSec?: number }) {
  const doc = get(program)
  if (!doc) return
  const chapters = doc.chapters ?? []
  const startSec = opts?.startSec ?? get(currentTime)
  const endSec =
    opts?.endSec ?? defaultChapterEnd(chapters, startSec, doc.music.durationSec)
  const chapter = clampChapter(
    {
      id: nextChapterId(chapters),
      label: resolveChapterLabel(chapters, opts?.label),
      startSec,
      endSec,
    },
    doc.music.durationSec,
  )
  updateProgram((d) => ({
    ...d,
    chapters: sortChapters([...chapters, chapter]),
  }))
  activeChapterId.set(chapter.id)
  closeChapterCreateDialog()
}

export function updateChapter(
  id: string,
  patch: Partial<ProgramChapter>,
  options?: { recordHistory?: boolean },
) {
  updateProgram((doc) => {
    const chapters = doc.chapters ?? []
    const current = chapters.find((c) => c.id === id)
    if (!current) return doc
    const merged = { ...current, ...patch }
    const clamped = clampChapter(merged, doc.music.durationSec)
    return {
      ...doc,
      chapters: sortChapters(chapters.map((c) => (c.id === id ? clamped : c))),
    }
  }, options)
}

export function deleteChapter(id: string) {
  updateProgram((doc) => ({
    ...doc,
    chapters: (doc.chapters ?? []).filter((c) => c.id !== id),
  }))
  if (get(activeChapterId) === id) activeChapterId.set(null)
}

export function renameChapter(id: string, label: string) {
  const trimmed = label.trim()
  if (!trimmed) return
  updateChapter(id, { label: trimmed })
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

/** Replace the selected event's code/type from the design builder (explicit edit, not add). */
export function applyBuilderToSelected(
  id: string,
  code: string,
  mode: BuilderMode,
  theatrical?: import('./studio/placement').TheatricalPlacement,
  expressionId?: string,
  durationSec?: number,
) {
  const inferred = inferEventFromPlacement(code, mode, {
    theatrical,
    expressionId,
    focus: theatrical?.focus,
  })
  updateProgram((doc) => ({
    ...doc,
    events: doc.events
      .map((e) => {
        if (e.id !== id) return e
        if (
          (e.stepSequenceRef || e.choreoSequenceRef) &&
          mode !== 'step'
        ) {
          return e
        }
        if (mode === 'theatrical') {
          const { stepSequenceRef: _s, choreoSequenceRef: _c, ...base } = e
          return {
            ...base,
            kind: 'theatrical' as const,
            label: inferred.label ?? code,
            expressionId: inferred.expressionId,
            element: undefined,
            beat: inferred.beat,
            time: {
              ...e.time,
              durationSec: durationSec ?? theatrical?.durationSec ?? e.time.durationSec ?? 3,
            },
          }
        }
        if (mode === 'choreo' || mode === 'pose') {
          const { stepSequenceRef: _s, choreoSequenceRef: _c, ...base } = e
          return {
            ...base,
            kind: mode,
            label: inferred.label ?? code,
            expressionId: inferred.expressionId,
            element: undefined,
            beat: undefined,
            time: {
              ...e.time,
              durationSec: durationSec ?? e.time.durationSec ?? 2.5,
            },
          }
        }
        const goe = e.element?.plannedGOE ?? DEFAULT_PLANNED_GOE
        const bv = e.element?.plannedBaseValue
        const preserveSequenceRef = Boolean(
          (e.stepSequenceRef || e.choreoSequenceRef) && mode === 'step',
        )
        const base = preserveSequenceRef
          ? e
          : (({ stepSequenceRef: _s, choreoSequenceRef: _c, ...rest }) => rest)(e)
        return {
          ...base,
          kind: inferred.kind,
          label: inferred.label ?? code,
          element: inferred.element
            ? {
                ...inferred.element,
                code,
                plannedGOE: goe,
                plannedBaseValue: bv,
              }
            : undefined,
        }
      })
      .sort((a, b) => a.time.startSec - b.time.startSec),
  }))
}

/** Re-derive competition category + ruleset when skater level axes change (auto mode only). */
export function syncProgramCategoryFromAthlete() {
  const athlete = get(athleteProfile)
  const doc = get(program)
  if (!doc || rulesetModeForDocument(doc) !== 'auto') return

  const category = resolveComplianceCategory(athlete)
  if (!category) return

  const segment = suggestedSegmentForCategory(
    category,
    normalizeProgramSegment(doc.segment),
  )
  const resolvedId = deriveRulesetProfile({
    ...readProgramContext(doc),
    category,
    segment,
  })?.id

  if (
    doc.competition?.category === category &&
    normalizeProgramSegment(doc.segment) === segment &&
    doc.ruleset?.id &&
    doc.ruleset.id === resolvedId
  ) {
    return
  }

  updateProgram((d) =>
    syncDocumentRuleset(
      applyProgramContextPatch(d, { category, segment, syncDuration: false }),
    ),
  )
}

export function setAthleteProfile(profile: AthleteProfile) {
  const current = get(athleteProfile)
  let next = normalizeAthleteProfile(profile)
  if (!personalizationAllowed('ATHLETE_IDENTITY', next)) {
    next = {
      ...next,
      label: current?.label ?? 'Unnamed athlete',
      age: current?.age,
      ageGroup: current?.ageGroup,
      club: current?.club,
      federation: current?.federation,
      discipline: current?.discipline ?? next.discipline,
    }
  }
  athleteProfile.set(next)
  try {
    localStorage.setItem('edges.studio.athlete.v1', JSON.stringify(next))
  } catch {
    /* ignore */
  }
  syncProgramCategoryFromAthlete()
}

export function loadAthleteProfile(): AthleteProfile | null {
  try {
    const raw = localStorage.getItem('edges.studio.athlete.v1')
    if (raw) return JSON.parse(raw) as AthleteProfile
  } catch {
    /* ignore */
  }
  return null
}

function persistAthleteProfile(next: AthleteProfile) {
  try {
    localStorage.setItem('edges.studio.athlete.v1', JSON.stringify(next))
  } catch {
    /* ignore */
  }
  return next
}

export function toggleRosterCode(category: 'jumps' | 'spins' | 'steps', code: string) {
  athleteProfile.update((p) => {
    if (!p) return p
    const roster = { ...p.roster }
    roster[category] = roster[category].map((e) =>
      e.code === code ? { ...e, enabled: e.enabled === false } : e,
    )
    return persistAthleteProfile({ ...p, roster })
  })
}

export function toggleRosterKnown(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate?: number,
) {
  athleteProfile.update((p) => {
    if (!p || !personalizationAllowed('ROSTER_REPERTOIRE', p)) return p
    const fallback = defaultSuccessRate ?? resolveDefaultSuccessRate(p.planning)
    const nextList =
      category === 'jumps'
        ? toggleJumpRosterKnown(p.roster.jumps, code, fallback)
        : toggleRosterEntryKnown(p.roster[category], code, fallback)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated Use toggleRosterKnown */
export function addRosterEntry(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate?: number,
) {
  toggleRosterKnown(category, code, defaultSuccessRate)
}

/** @deprecated */
export function disableRosterEntry(category: 'jumps' | 'spins' | 'steps', code: string) {
  removeRosterEntry(category, code)
}

export function removeRosterEntry(category: 'jumps' | 'spins' | 'steps', code: string) {
  athleteProfile.update((p) => {
    if (!p) return p
    const nextList = p.roster[category].filter((e) => e.code !== code)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated */
export function cycleRosterEntry(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  defaultSuccessRate = 0.75,
) {
  toggleRosterKnown(category, code, defaultSuccessRate)
}

export function setRosterSuccessRate(
  category: 'jumps' | 'spins' | 'steps',
  code: string,
  successRate: number,
) {
  athleteProfile.update((p) => {
    if (!p || !personalizationAllowed('ROSTER_SUCCESS_RATES', p)) return p
    const clamped = Math.max(0.05, Math.min(1, successRate))
    const nextList =
      category === 'jumps'
        ? nextJumpRosterAfterSuccessRate(p.roster.jumps, code, clamped)
        : nextRosterAfterSuccessRate(p.roster[category], code, clamped)
    return persistAthleteProfile({ ...p, roster: { ...p.roster, [category]: nextList } })
  })
}

/** @deprecated Use setRosterSuccessRate */
export const setRosterLandRate = setRosterSuccessRate

export function importAthleteProfile(raw: AthleteProfile, opts?: { attestConsent?: boolean }) {
  let profile = normalizeImportedAthleteProfile(raw)
  if (opts?.attestConsent) {
    profile = grantConsent(profile)
  }
  setAthleteProfile(profile)
  return profile
}

export async function ensureAthleteProfile() {
  const cached = loadAthleteProfile()
  if (cached) {
    const profile = normalizeAthleteProfile(cached)
    athleteProfile.set(profile)
    syncProgramCategoryFromAthlete()
    return profile
  }
  try {
    const res = await fetch('/demo/athlete.example.json')
    if (res.ok) {
      const data = (await res.json()) as AthleteProfile
      const profile = normalizeAthleteProfile(data)
      setAthleteProfile(profile)
      return profile
    }
  } catch {
    /* optional */
  }
  return null
}

export function setBuilderPreview(payload: PlacementPayload | null) {
  builderPreview.set(payload)
}

export function armPlacement(payload: PlacementPayload) {
  beginPlacementGhost(payload)
}

export function beginPlacementGhost(payload: PlacementPayload, pos?: Point) {
  cancelPathDrawSession()
  const doc = get(program)
  const existing = doc ? findUnplacedEventForPayload(doc.events, payload) : null
  const currentGhost = get(placementGhost)
  const stagingExtra = currentGhost ? [currentGhost.pos] : []
  const resolvedPos =
    pos !== undefined
      ? clampToRink(pos)
      : resolveStagingPosition(doc?.events ?? [], { extra: stagingExtra })
  if (existing) {
    beginPlaceExistingEvent(existing.id, resolvedPos)
    return
  }
  placementGhost.set({ payload, pos: resolvedPos })
  pendingPlacement.set(null)
  drawMode.set(false)
  rinkMenu.set(null)
}

/** Arm drag-to-place for an existing protocol row that has no ice position yet. */
export function beginPlaceExistingEvent(eventId: string, pos?: Point) {
  cancelPathDrawSession()
  const doc = get(program)
  const currentGhost = get(placementGhost)
  const stagingExtra = currentGhost ? [currentGhost.pos] : []
  const resolvedPos =
    pos !== undefined
      ? clampToRink(pos)
      : resolveStagingPosition(doc?.events ?? [], {
          excludeEventId: eventId,
          extra: stagingExtra,
        })
  placementGhost.set({ existingEventId: eventId, pos: resolvedPos })
  selectedId.set(eventId)
  pendingPlacement.set(null)
  drawMode.set(false)
  rinkMenu.set(null)
}

export function movePlacementGhost(pos: Point) {
  placementGhost.update((g) => (g ? { ...g, pos: clampToRink(pos) } : g))
}

export function commitPlacementGhost(): string | null {
  const g = get(placementGhost)
  if (!g) return null
  placementGhost.set(null)

  if (g.existingEventId) {
    const rinkPos = clampToRink(g.pos)
    updateProgram((doc) => ({
      ...doc,
      events: doc.events.map((e) =>
        e.id === g.existingEventId ? placePayloadOnEvent(e, rinkPos) : e,
      ),
    }))
    selectedId.set(g.existingEventId)
    return g.existingEventId
  }

  if (!g.payload) return null
  return placeElementAt(g.payload, g.pos)
}

export function clearPlacement() {
  pendingPlacement.set(null)
  placementGhost.set(null)
  rinkMenu.set(null)
}

export function placeElementAt(
  payload: PlacementPayload,
  pos: Point,
  startSec?: number,
): string | null {
  const doc = get(program)
  if (!doc) return null

  placementGhost.set(null)

  const existing = findUnplacedEventForPayload(doc.events, payload)
  if (existing) {
    let id: string | null = existing.id
    updateProgram((d) => ({
      ...d,
      events: d.events.map((e) => {
        if (e.id !== existing.id) return e
        const placed = placePayloadOnEvent(e, pos)
        if (placed.element && placed.element.plannedGOE == null) {
          return {
            ...placed,
            element: { ...placed.element, plannedGOE: DEFAULT_PLANNED_GOE },
          }
        }
        return placed
      }),
    }))
    selectedId.set(existing.id)
    pendingPlacement.set(null)
    rinkMenu.set(null)
    return id
  }

  let newId: string | null = null
  let placedStart = 0
  let placedCode = payload.code
  const playheadAtPlace = get(currentTime)
  updateProgram((d) => {
    const rinkPos = clampToRink(pos)
    const inferred = inferEventFromPlacement(payload.code, payload.mode, {
      theatrical: payload.theatrical,
      expressionId: payload.expressionId,
      focus: payload.theatrical?.focus,
    })
    const idPrefix =
      inferred.kind === 'theatrical'
        ? 't'
        : inferred.kind === 'choreo'
          ? 'c'
          : inferred.kind === 'pose'
            ? 'p'
            : 'e'
    const id = nextEventId(d.events, idPrefix)
    newId = id
    const durationSec =
      payload.mode === 'theatrical'
        ? (payload.durationSec ?? payload.theatrical?.durationSec ?? 3)
        : payload.mode === 'choreo' || payload.mode === 'pose'
          ? (payload.durationSec ?? 2.5)
          : inferred.kind === 'element'
            ? 1.6
            : 2
    const chapter = findChapter(d.chapters, get(activeChapterId))
    const t = resolvePlacementStartSec(d.events, get(currentTime), durationSec, {
      chapter,
      musicDurationSec: d.music.durationSec,
      explicitStartSec: startSec,
    })
    placedStart = t
    placedCode = inferred.label ?? payload.code
    const bv =
      inferred.element?.code != null ? elementValue(inferred.element.code, d) : null
    const event: ProgramEvent = {
      id,
      kind: inferred.kind,
      label: inferred.label ?? payload.code,
      expressionId: inferred.expressionId,
      time: { startSec: Math.max(0, t), durationSec },
      entry: { pos: rinkPos },
      exit: { pos: rinkPos },
      ...(inferred.element
        ? {
            element: {
              ...inferred.element,
              plannedBaseValue: bv ?? undefined,
              plannedGOE: DEFAULT_PLANNED_GOE,
            },
          }
        : {}),
      ...(inferred.beat ? { beat: inferred.beat } : {}),
    }
    const events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...d, events }
  })
  if (newId) {
    currentTime.set(placedStart)
    const after = placementAfterEventHint(doc.events, playheadAtPlace, startSec)
    flashPlacementNotice(formatPlacementHint(placedStart, after, placedCode))
    reportTimelinePlacementFeedback(newId)
    syncProgramIceCoverage()
    selectedId.set(newId)
    pendingPlacement.set(null)
    rinkMenu.set(null)
  }
  return newId
}

export function reportTimelinePlacementFeedback(eventId: string) {
  const doc = get(program)
  if (!doc) return
  const event = doc.events.find((e) => e.id === eventId)
  if (!event) return
  const dur = event.time.durationSec ?? 1.6
  const issues = analyzeEventTimelinePlacement(
    doc.events,
    eventId,
    event.time.startSec,
    dur,
    get(glideSpeedMps),
  )
  const { warnings } = partitionPlacementIssues(issues, false)
  if (warnings.length) {
    flashTimelineNotice(formatTimelineIssues(warnings))
  }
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

export function copyEvent(id: string) {
  const doc = get(program)
  const event = doc?.events.find((e) => e.id === id)
  if (!event) return
  eventClipboard.set(structuredClone(event))
}

export function pasteEvent(anchorPos?: Point, startSec?: number): string | null {
  const clip = get(eventClipboard)
  const doc = get(program)
  if (!clip || !doc) return null

  const pos = clampToRink(anchorPos ?? get(pasteRinkAnchor))
  const durationSec = clip.time.durationSec ?? 1.6
  const chapter = findChapter(doc.chapters, get(activeChapterId))
  const playheadAtPlace = get(currentTime)
  const t = resolvePlacementStartSec(doc.events, playheadAtPlace, durationSec, {
    chapter,
    musicDurationSec: doc.music.durationSec,
    explicitStartSec: startSec,
  })
  const newId = nextEventId(doc.events)
  const event = cloneEventAt(clip, newId, pos, t)

  updateProgram((d) => {
    const events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...d, events }
  })
  currentTime.set(t)
  const after = placementAfterEventHint(doc.events, playheadAtPlace, startSec)
  const code = clip.element?.code ?? clip.label ?? 'element'
  flashPlacementNotice(formatPlacementHint(t, after, code))
  selectedId.set(newId)
  rinkMenu.set(null)
  syncProgramIceCoverage()
  return newId
}

export function duplicateEvent(id: string): string | null {
  const doc = get(program)
  const source = doc?.events.find((e) => e.id === id)
  if (!source || !doc) return null

  const newId = nextEventId(doc.events)
  const event = cloneEventAt(
    source,
    newId,
    duplicateOffsetPos(source),
    duplicateStartSec(source),
  )

  updateProgram((d) => {
    const events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...d, events }
  })
  selectedId.set(newId)
  rinkMenu.set(null)
  syncProgramIceCoverage()
  return newId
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
