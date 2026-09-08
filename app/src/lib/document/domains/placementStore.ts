/** Placement ghost, builder preview, footnote notices, and rink place/commit. */

import { derived, get, writable } from 'svelte/store'

import { elementValue, DEFAULT_PLANNED_GOE } from '../../engine/score'
import { canArmBuilderReplace } from '../../studio/designEditGrammar'
import { resolveDocumentDesignSpeedMps } from '../../studio/designInputs'
import { activeChapter, activeChapterId } from './chapterUiStore'
import { rinkMenu } from './contextMenuStore'
import { findChapter } from '../../studio/chapters'
import {
  clampToRink,
  findUnplacedEventForPayload,
  inferEventFromPlacement,
  nextEventId,
  placePayloadOnEvent,
  resolveVisibleStagingPosition,
  type BuilderMode,
  type PlacementPayload,
  type TheatricalPlacement,
} from '../../studio/placement'
import { canvasRinkScale, canvasView } from '../../studio/canvasView'
import { buildRinkViewportContext } from '../../studio/rinkViewport'
import { studioLayoutContext } from '../../studio/studioLayoutContext'
import { applyAutoPathAfterPlacement } from '../../studio/pathPlacement'
import { danglingLegTargetPoint } from '../../studio/pathDraw'
import { studioConfig } from '../../studio/studioConfig'
import { defaultDurationForPlacement, eventDurationSec } from '../../studio/durationDefaults'
import {
  formatPlacementHint,
  placementAfterEventHint,
  priorEventForInsert,
  resolvePlacementStartSec,
} from '../../studio/placementTiming'
import { analyzePlacementPhysics, type PlacementPhysicsHint } from '../../studio/placementPhysics'
import {
  analyzeEventTimelinePlacement,
  formatTimelineIssues,
  partitionPlacementIssues,
} from '../../studio/pathTimeConflict'
import { rosterFilterForEvent } from '../../studio/rosterCandidates'
import { syncProgramIceCoverage } from '../../studio/syncProgramIceCoverage'
import type { Point, ProgramEvent } from '../../types'
import { program, updateProgram } from '../core'
import { registerUiReset } from '../resetRegistry'
import { selectedId } from './selectionStore'
import { currentTime } from './transportStore'

export const placementNotice = writable<string | null>(null)
export const timelineNotice = writable<string | null>(null)

let placementNoticeTimer: ReturnType<typeof setTimeout> | undefined
let timelineNoticeTimer: ReturnType<typeof setTimeout> | undefined

/** Deferred to avoid placementStore ↔ pathSaveEffects import cycle. */
function refitTailAfterPlacement(eventId: string) {
  void import('../../studio/pathSaveEffects').then(({ tryAutoRefitMovementTail }) => {
    tryAutoRefitMovementTail(eventId)
  })
}

export function flashPlacementNotice(text: string, ms = 5000) {
  placementNotice.set(text)
  if (placementNoticeTimer) clearTimeout(placementNoticeTimer)
  placementNoticeTimer = setTimeout(() => {
    placementNotice.set(null)
    placementNoticeTimer = undefined
  }, ms)
}

export function flashTimelineNotice(text: string, ms = 5000) {
  timelineNotice.set(text)
  if (timelineNoticeTimer) clearTimeout(timelineNoticeTimer)
  timelineNoticeTimer = setTimeout(() => {
    timelineNotice.set(null)
    timelineNoticeTimer = undefined
  }, ms)
}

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

export const builderPreview = writable<PlacementPayload | null>(null)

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

export const placementGhost = writable<{
  payload?: PlacementPayload
  existingEventId?: string
  pos: Point
} | null>(null)

/** Rink position chosen via blank-ice Place element… — consumed on next ghost/place. */
export const placementAnchorPos = writable<Point | null>(null)

export type BuilderPaneRequest = { tab: 'roster'; focus: true }

export const builderPaneRequest = writable<BuilderPaneRequest | null>(null)

function takePlacementAnchorPos(): Point | null {
  const anchored = get(placementAnchorPos)
  if (!anchored) return null
  placementAnchorPos.set(null)
  return anchored
}

function resolvePlacementPos(
  explicit: Point | undefined,
  docEvents: ProgramEvent[],
  opts?: { excludeEventId?: string; extra?: Point[] },
): Point {
  if (explicit !== undefined) return clampToRink(explicit)
  const anchored = takePlacementAnchorPos()
  if (anchored) return clampToRink(anchored)
  if (get(studioConfig).placeAtDanglingPathTip) {
    const danglingTarget = danglingLegTargetPoint(docEvents)
    if (danglingTarget) return clampToRink(danglingTarget)
  }
  const layout = get(studioLayoutContext)
  const view = get(canvasView)
  const rinkScale = get(canvasRinkScale)
  const ctx =
    layout && view.w > 0
      ? buildRinkViewportContext(layout, view, rinkScale)
      : null
  return resolveVisibleStagingPosition(docEvents, ctx, opts)
}

export function clearPlacementAnchor() {
  placementAnchorPos.set(null)
}

export function requestPlaceElementAt(pos: Point) {
  placementAnchorPos.set(clampToRink(pos))
  builderPaneRequest.set({ tab: 'roster', focus: true })
  flashPlacementNotice('Pick an element from Roster to place here')
}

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

let armPlacementHook: (() => void) | undefined

/** Called before arming placement — store registers path-draw cancel. */
export function registerPlacementArmHook(fn: () => void): void {
  armPlacementHook = fn
}

function beforeArmPlacement(): void {
  armPlacementHook?.()
}

export function applyBuilderToSelected(
  id: string,
  code: string,
  mode: BuilderMode,
  theatrical?: TheatricalPlacement,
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
        if ((e.stepSequenceRef || e.choreoSequenceRef) && mode !== 'step') {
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
              durationSec:
                durationSec ??
                defaultDurationForPlacement({
                  kind: 'theatrical',
                  theatricalDurationSec: theatrical?.durationSec,
                  expressionId: inferred.expressionId,
                }),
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
              durationSec:
                durationSec ??
                defaultDurationForPlacement({
                  kind: mode,
                  expressionId: inferred.expressionId,
                }),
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

export function setBuilderPreview(payload: PlacementPayload | null) {
  builderPreview.set(payload)
}

export function armPlacement(payload: PlacementPayload) {
  beginPlacementGhost(payload)
}

export function beginPlacementGhost(payload: PlacementPayload, pos?: Point) {
  beforeArmPlacement()
  const doc = get(program)
  const existing = doc ? findUnplacedEventForPayload(doc.events, payload) : null
  const currentGhost = get(placementGhost)
  const stagingExtra = currentGhost ? [currentGhost.pos] : []
  const resolvedPos = resolvePlacementPos(pos, doc?.events ?? [], { extra: stagingExtra })
  if (existing) {
    beginPlaceExistingEvent(existing.id, resolvedPos)
    return
  }
  placementGhost.set({ payload, pos: resolvedPos })
  pendingPlacement.set(null)
  rinkMenu.set(null)
}

export function beginPlaceExistingEvent(eventId: string, pos?: Point) {
  beforeArmPlacement()
  const doc = get(program)
  const currentGhost = get(placementGhost)
  const stagingExtra = currentGhost ? [currentGhost.pos] : []
  const resolvedPos = resolvePlacementPos(pos, doc?.events ?? [], {
    excludeEventId: eventId,
    extra: stagingExtra,
  })
  placementGhost.set({ existingEventId: eventId, pos: resolvedPos })
  selectedId.set(eventId)
  pendingPlacement.set(null)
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
    const eventId = g.existingEventId
    updateProgram((doc) => {
      let events = doc.events.map((e) =>
        e.id === eventId ? placePayloadOnEvent(e, rinkPos) : e,
      )
      events = applyAutoPathAfterPlacement(eventId, events)
      return { ...doc, events }
    })
    selectedId.set(eventId)
    refitTailAfterPlacement(eventId)
    return eventId
  }

  if (!g.payload) return null
  return placeElementAt(g.payload, g.pos)
}

export function clearPlacement() {
  pendingPlacement.set(null)
  placementGhost.set(null)
  placementAnchorPos.set(null)
  rinkMenu.set(null)
}

export function placeElementAt(
  payload: PlacementPayload,
  pos?: Point,
  startSec?: number,
): string | null {
  const doc = get(program)
  if (!doc) return null

  placementGhost.set(null)
  const rinkPos = resolvePlacementPos(pos, doc.events)

  const existing = findUnplacedEventForPayload(doc.events, payload)
  if (existing) {
    const id: string | null = existing.id
    updateProgram((d) => {
      let events = d.events.map((e) => {
        if (e.id !== existing.id) return e
        const placed = placePayloadOnEvent(e, rinkPos)
        if (placed.element && placed.element.plannedGOE == null) {
          return {
            ...placed,
            element: { ...placed.element, plannedGOE: DEFAULT_PLANNED_GOE },
          }
        }
        return placed
      })
      events = applyAutoPathAfterPlacement(existing.id, events)
      return { ...d, events }
    })
    refitTailAfterPlacement(existing.id)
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
    const durationSec = defaultDurationForPlacement({
      kind: inferred.kind,
      durationSec: payload.durationSec,
      expressionId: inferred.expressionId ?? payload.expressionId,
      theatricalDurationSec: payload.theatrical?.durationSec,
      elementCode: inferred.element?.code ?? payload.code,
      elementType: inferred.element?.type,
    })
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
    let events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    events = applyAutoPathAfterPlacement(id, events)
    return { ...d, events }
  })
  if (newId) {
    refitTailAfterPlacement(newId)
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
  const dur = eventDurationSec(event)
  const issues = analyzeEventTimelinePlacement(
    doc.events,
    eventId,
    event.time.startSec,
    dur,
    resolveDocumentDesignSpeedMps(doc),
  )
  const { warnings } = partitionPlacementIssues(issues, false)
  if (warnings.length) {
    flashTimelineNotice(formatTimelineIssues(warnings))
  }
}

registerUiReset(() => {
  pendingPlacement.set(null)
  builderPreview.set(null)
  clearBuilderReplace()
  placementGhost.set(null)
  placementAnchorPos.set(null)
  builderPaneRequest.set(null)
})
