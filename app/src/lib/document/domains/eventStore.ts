/** Event CRUD — timeline position, rink placement, delete, protocol restore. */

import { get } from 'svelte/store'

import { DEFAULT_PLANNED_GOE } from '../../engine/score'
import { snapSecToBeat } from '../../music/beatMap'
import {
  clearOwnOutgoingPath,
  clearPathForAnchor,
  moveEventOnRinkPreservingPaths,
  repairPathLegs,
} from '../../studio/pathDraw'
import {
  analyzeEventTimelinePlacement,
  formatTimelineIssues,
  partitionPlacementIssues,
} from '../../studio/pathTimeConflict'
import { inferEventFromPlacement, nextEventId } from '../../studio/placement'
import { isRippleEditActive, rippleTimelineHeld } from '../../studio/keyboardShortcuts'
import { studioConfig } from '../../studio/studioConfig'
import { planRippleTimelineMove } from '../../studio/timelineRipple'
import { syncProgramIceCoverage } from '../../studio/syncProgramIceCoverage'
import type { Point, ProgramEvent } from '../../types'
import { program, updateProgram } from '../core'
import { closeContextMenus, rinkMenu } from './contextMenuStore'
import { clearPathDrawState, pathDrawSession } from './pathDrawStore'
import { clearChapterFilter } from './chapterUiStore'
import {
  clearBuilderReplace,
  clearPlacement,
  flashTimelineNotice,
  builderReplaceTargetId,
} from './placementStore'
import { eventDurationSec, defaultDurationSec } from '../../studio/durationDefaults'
import { resolveDocumentDesignSpeedMps } from '../../studio/designInputs'
import {
  clearMovementSelection,
  removeMovementSelection,
  selectedAnnotationId,
  selectedId,
} from './selectionStore'
import { currentTime } from './transportStore'

const EVENT_MIN_DURATION_SEC = 0.1
const EVENT_TIME_EPS = 0.05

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

/**
 * Apply an optimizer-proposed element-code swap — code, label, and plannedBaseValue in one
 * mutation/one undo entry (mirrors updateTurnCode's pattern). Previously this was three separate
 * updateElement/updateEvent calls, each pushing its own history snapshot, so one undo only
 * partially reverted an accepted suggestion. plannedBaseValue is always set to the fresh lookup
 * (including undefined when no ruleset can derive one) rather than left holding the old
 * element's value under the new code.
 */
export function applyElementCodeSwap(
  id: string,
  code: string,
  plannedBaseValue: number | undefined,
): void {
  updateProgram((doc) => ({
    ...doc,
    events: doc.events.map((e) => {
      if (e.id !== id || !e.element) return e
      return {
        ...e,
        label: code,
        element: { ...e.element, code, plannedBaseValue },
      }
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
  options?: { recordHistory?: boolean; silent?: boolean; suppressRipple?: boolean },
): boolean {
  const doc = get(program)
  if (!doc) return false
  const event = doc.events.find((e) => e.id === id)
  if (!event) return false
  const dur = eventDurationSec(event)
  const max = doc.music.durationSec
  const latestStart = Math.max(0, max - dur)
  let t = Math.round(Math.max(0, Math.min(latestStart, startSec)) * 10) / 10
  if (get(studioConfig).snapToBeat && doc.music.beatMap?.length) {
    t = Math.round(snapSecToBeat(t, doc.music.beatMap) * 10) / 10
    t = Math.max(0, Math.min(latestStart, t))
  }

  if (Math.abs(t - event.time.startSec) < 0.05) return true

  const issues = analyzeEventTimelinePlacement(
    doc.events,
    id,
    t,
    dur,
    resolveDocumentDesignSpeedMps(doc),
  )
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

  const cfg = get(studioConfig)
  const useRipple = isRippleEditActive(cfg, get(rippleTimelineHeld)) && !options?.suppressRipple

  updateProgram(
    (doc) => {
      if (useRipple) {
        const rippled = planRippleTimelineMove(doc.events, id, t, {
          snapToBeat: cfg.snapToBeat,
          beatMap: doc.music.beatMap,
          musicDurationSec: doc.music.durationSec,
        })
        if (rippled) return { ...doc, events: rippled }
      }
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

/** Resize an event on the timeline by dragging start or end edge (D4). */
export function resizeEventTime(
  id: string,
  edge: 'start' | 'end',
  pointerSec: number,
  options?: { recordHistory?: boolean; silent?: boolean },
): boolean {
  const doc = get(program)
  if (!doc) return false
  const event = doc.events.find((e) => e.id === id)
  if (!event) return false

  const currentStart = event.time.startSec
  const currentDur = eventDurationSec(event)
  const endSec = currentStart + currentDur
  const max = doc.music.durationSec

  let nextStart = currentStart
  let nextDur = currentDur

  if (edge === 'end') {
    const rawDur = pointerSec - currentStart
    nextDur =
      Math.round(
        Math.max(EVENT_MIN_DURATION_SEC, Math.min(max - currentStart, rawDur)) * 10,
      ) / 10
    if (get(studioConfig).snapToBeat && doc.music.beatMap?.length) {
      const snappedEnd = snapSecToBeat(currentStart + nextDur, doc.music.beatMap)
      nextDur =
        Math.round(
          Math.max(
            EVENT_MIN_DURATION_SEC,
            Math.min(max - currentStart, snappedEnd - currentStart),
          ) * 10,
        ) / 10
    }
  } else {
    let rawStart =
      Math.round(Math.max(0, Math.min(endSec - EVENT_MIN_DURATION_SEC, pointerSec)) * 10) / 10
    if (get(studioConfig).snapToBeat && doc.music.beatMap?.length) {
      rawStart = Math.round(snapSecToBeat(rawStart, doc.music.beatMap) * 10) / 10
      rawStart = Math.max(0, Math.min(endSec - EVENT_MIN_DURATION_SEC, rawStart))
    }
    nextStart = rawStart
    nextDur = Math.round((endSec - nextStart) * 10) / 10
  }

  if (
    Math.abs(nextStart - currentStart) < EVENT_TIME_EPS &&
    Math.abs(nextDur - currentDur) < EVENT_TIME_EPS
  ) {
    return true
  }

  const issues = analyzeEventTimelinePlacement(
    doc.events,
    id,
    nextStart,
    nextDur,
    resolveDocumentDesignSpeedMps(doc),
  )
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
        .map((e) =>
          e.id === id
            ? { ...e, time: { ...e.time, startSec: nextStart, durationSec: nextDur } }
            : e,
        )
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
  const session = get(pathDrawSession)
  if (
    session &&
    [session.eventId, session.armedEventId, session.startEventId, session.lastSnapEventId].includes(
      id,
    )
  ) {
    clearPathDrawState()
  }

  updateProgram((doc) => {
    const victim = doc.events.find((e) => e.id === id)
    if (!victim) return doc

    let events = clearPathForAnchor(doc.events, id)
    events = events.filter((e) => e.id !== id)
    if (victim.element?.type === 'step_sequence') {
      events = events.map((e) => {
        if (e.stepSequenceRef !== id) return e
        const { stepSequenceRef: _drop, ...rest } = e
        return rest
      })
    }
    if (victim.element?.type === 'choreo_sequence') {
      events = events.map((e) => {
        if (e.choreoSequenceRef !== id) return e
        const { choreoSequenceRef: _drop, ...rest } = e
        return rest
      })
    }
    events = repairPathLegs(events, { harvestInferredLegs: false })
    return { ...doc, events }
  })
  if (get(selectedId) === id) selectedId.set(null)
  if (get(builderReplaceTargetId) === id) clearBuilderReplace()
  removeMovementSelection(id)
  rinkMenu.set(null)
  syncProgramIceCoverage()
}

/** "Delete path" from the UI — only this element's own outgoing leg, never its predecessor's. */
export function clearEventPath(id: string) {
  updateProgram((doc) => ({
    ...doc,
    events: repairPathLegs(clearOwnOutgoingPath(doc.events, id), {
      harvestInferredLegs: get(studioConfig).autoPathOnPlacement,
    }),
  }))
}

export function moveEventToPlayhead(id: string) {
  moveEventStart(id, get(currentTime))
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
  clearMovementSelection()
  closeContextMenus()
}

/** @deprecated use clearIce */
export const clearCanvas = clearIce

/** Remove all events and wipe the protocol sheet. */
export function clearProgram() {
  clearPathDrawState()
  clearPlacement()
  updateProgram((doc) => ({
    ...doc,
    meta: { ...doc.meta, title: 'Untitled program', notes: undefined },
    protocolPlan: undefined,
    events: [],
    chapters: undefined,
    annotations: undefined,
  }))
  selectedId.set(null)
  selectedAnnotationId.set(null)
  clearMovementSelection()
  clearChapterFilter()
  closeContextMenus()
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
      time: { startSec: item.startSec, durationSec: defaultDurationSec('element') },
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
