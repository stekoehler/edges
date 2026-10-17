/** In-progress Bézier path draw session on the rink. */

import { get, writable } from 'svelte/store'

import {
  appendBezierPoint,
  appendFreehandStroke,
  appendPathDrawPoint,
  checkEndpointLink,
  collectSnapAnchorsWithOwners,
  eventLabel,
  findPathOwnerEventId,
  lastSnapEventIdInDraft,
  outgoingPathOwnerId,
  repairPathLegs,
  resyncPathEndpointPositions,
  resolvePathLegTarget,
  snappedLegTarget,
  snapToAnchorsWithOwners,
  truncatePathToFirstTarget,
  updateSegmentControl,
  type SnapAnchor,
} from '../../studio/pathDraw'
import { applyGlideRefitAfterPathSave } from '../../studio/pathSaveEffects'
import { studioConfig } from '../../studio/studioConfig'
import { extractLegSegments } from '../../studio/skaterTrajectory'
import { clampToRink } from '../../studio/placement'
import { syncProgramIceCoverage } from '../../studio/syncProgramIceCoverage'
import type { CubicSegment, PathCurve, Point, ProgramEvent } from '../../types'
import { program, updateProgram } from '../core'
import { registerUiReset } from '../resetRegistry'
import { rinkMenu } from './contextMenuStore'
import { placementGhost, placementAnchorPos, registerPlacementArmHook } from './placementStore'

export const drawMode = writable(false)
/** When true, a drag in draw mode is captured as a freehand stroke instead of one clicked point. */
export const freehandDrawMode = writable(false)

/**
 * repairPathLegs, but never harvests inferred legs onto/from a freehand stroke. Auto-harvest
 * infers a leg's owner from geometric proximity alone; a freehand stroke is an imprecise,
 * hand-drawn gesture that can pass close to unrelated elements in the middle of the rink without
 * meaning to connect to them, so it opts out of placeAtDanglingPathTip's harvesting rather than
 * risk auto-claiming/reassigning legs it didn't intend.
 */
function repairPathLegsAfterDraw(events: ProgramEvent[]): ProgramEvent[] {
  return repairPathLegs(events, {
    harvestInferredLegs: get(studioConfig).placeAtDanglingPathTip && !get(freehandDrawMode),
  })
}

export interface SavedEventPath {
  pathCurve?: PathCurve
  path?: Point[]
}

export interface PathDrawSession {
  eventId: string
  /** Element the coach clicked to arm path draw (may differ from path storage owner). */
  armedEventId: string
  /** @deprecated use armedEventId — kept for session migration. */
  startEventId: string
  /** Last event anchor snapped to while extending this path. */
  lastSnapEventId: string
  eventLabel: string
  /** True when arming from an existing path (edit), not a fresh draw. */
  editing?: boolean
  draftSegments: CubicSegment[]
  /** Per-event snapshots before draw touched them (cancel restores all). */
  savedByEventId: Record<string, SavedEventPath>
  warnings: string[]
}

/** In-progress path edit — commit with savePathDrawSession or discard with cancelPathDrawSession. */
export const pathDrawSession = writable<PathDrawSession | null>(null)

/** Clear draw UI without restoring path snapshots (undo / package load). */
export function clearPathDrawState() {
  pathDrawSession.set(null)
  drawMode.set(false)
  freehandDrawMode.set(get(studioConfig).freehandPathDrawDefault)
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

/**
 * Does this element already have a path of its OWN worth continuing, i.e. an outgoing leg —
 * not merely an incoming leg some earlier element owns. "DRAW PATH" used to default its
 * editing-vs-fresh decision off findPathOwnerEventId, which falls back to the incoming owner:
 * arming an element that already had an incoming leg from elsewhere silently repurposed the
 * whole draw session onto that upstream owner instead of starting a fresh outgoing draft —
 * truncatePathToFirstTarget then chopped the newly-drawn points back off at the pre-existing
 * hop on save, since the leg the user thought they were drawing was never the one being edited.
 */
function eventHasCommittedPath(eventId: string, events: ProgramEvent[]): boolean {
  const self = events.find((e) => e.id === eventId)
  if ((self?.path?.length ?? 0) > 0) return true
  return outgoingPathOwnerId(eventId, events) != null
}

export function beginPathDrawSession(eventId: string, options?: { edit?: boolean }) {
  const doc = get(program)
  if (!doc) return

  const editing = options?.edit ?? eventHasCommittedPath(eventId, doc.events)

  let ownerId = eventId
  let existing: CubicSegment[] = []

  if (editing) {
    const linkedOwnerId = findPathOwnerEventId(eventId, doc.events)
    ownerId = linkedOwnerId ?? eventId
    const ownerEv = doc.events.find((e) => e.id === ownerId)
    const raw = ownerEv?.pathCurve?.segments ?? []
    if (raw.length) {
      if (!linkedOwnerId || linkedOwnerId === eventId) {
        existing = truncatePathToFirstTarget(ownerId, raw, doc.events)
      } else {
        existing = extractLegSegments(raw, linkedOwnerId, eventId, doc.events)
      }
    }
  }

  const ownerEvent = doc.events.find((e) => e.id === ownerId)
  const armedEvent = doc.events.find((e) => e.id === eventId)
  if (!ownerEvent || !armedEvent) return

  const draftSegments = existing.length
    ? resyncPathEndpointPositions(ownerEvent, [...existing], doc.events)
    : []

  pathDrawSession.set({
    eventId: ownerId,
    armedEventId: eventId,
    startEventId: eventId,
    lastSnapEventId: lastSnapEventIdInDraft(draftSegments, eventId, doc.events),
    eventLabel: eventLabel(armedEvent),
    editing,
    draftSegments,
    savedByEventId: { [ownerId]: snapshotEventPath(ownerEvent) },
    warnings: [],
  })
  drawMode.set(true)
  freehandDrawMode.set(get(studioConfig).freehandPathDrawDefault)
  rinkMenu.set(null)
  placementGhost.set(null)
  placementAnchorPos.set(null)
}

export function pathDrawSessionCanSave(session: PathDrawSession | null): boolean {
  if (!session) return false
  if (session.draftSegments.length > 0) return true
  if (!session.editing) return false
  return Object.values(session.savedByEventId).some(
    (saved) => (saved.pathCurve?.segments?.length ?? 0) > 0 || (saved.path?.length ?? 0) > 0,
  )
}

export function tryAutoSavePathDrawSession(): boolean {
  if (!get(studioConfig).autoSavePaths) return false
  if (!pathDrawSessionCanSave(get(pathDrawSession))) return false
  savePathDrawSession()
  return true
}

export type PathDrawDisarmResult = 'saved' | 'cancelled' | 'idle'

/** Leave draw mode — auto-save when enabled, otherwise cancel (restore snapshots). */
export function disarmPathDrawSession(): PathDrawDisarmResult {
  const session = get(pathDrawSession)
  if (!session) {
    drawMode.set(false)
    freehandDrawMode.set(get(studioConfig).freehandPathDrawDefault)
    return 'idle'
  }
  if (get(studioConfig).autoSavePaths && pathDrawSessionCanSave(session)) {
    savePathDrawSession()
    return 'saved'
  }
  cancelPathDrawSession()
  return 'cancelled'
}

export function cancelPathDrawSession() {
  const session = get(pathDrawSession)
  if (session) {
    const restoreIds = new Set(Object.keys(session.savedByEventId))
    updateProgram(
      (doc) => ({
        ...doc,
        events: doc.events.map((e) => {
          if (!restoreIds.has(e.id)) return e
          const saved = session.savedByEventId[e.id]
          return { ...e, pathCurve: saved.pathCurve, path: saved.path }
        }),
      }),
      { recordHistory: false },
    )
  }
  clearPathDrawState()
}

export function savePathDrawSession() {
  const session = get(pathDrawSession)
  if (!session) {
    drawMode.set(false)
    freehandDrawMode.set(get(studioConfig).freehandPathDrawDefault)
    return
  }
  if (!session.draftSegments.length && !session.editing) {
    clearPathDrawState()
    return
  }
  let refitToId = ''
  const ownerId = session.eventId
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
      refitToId = target?.id ?? ''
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
    return { ...doc, events: repairPathLegsAfterDraw(events) }
  })
  syncProgramIceCoverage()

  applyGlideRefitAfterPathSave(ownerId, refitToId)

  clearPathDrawState()
}

export function undoPathDrawPoint() {
  const doc = get(program)
  pathDrawSession.update((session) => {
    if (!session || !session.draftSegments.length) return session
    const draftSegments = session.draftSegments.slice(0, -1)
    const lastSnapEventId = doc
      ? lastSnapEventIdInDraft(draftSegments, session.armedEventId ?? session.startEventId, doc.events)
      : session.lastSnapEventId
    return { ...session, draftSegments, warnings: [], lastSnapEventId }
  })
}

/**
 * Empty the draft so the coach can redraw a leg from scratch. Editing preloads the existing leg
 * as the draft, so new points would otherwise append past its target and be truncated back off
 * on save. Cancel still restores the snapshot; saving without drawing anything deletes the path.
 */
export function clearPathDrawDraft() {
  pathDrawSession.update((session) => {
    if (!session || !session.draftSegments.length) return session
    return {
      ...session,
      draftSegments: [],
      warnings: [],
      lastSnapEventId: session.armedEventId ?? session.startEventId,
    }
  })
}

/**
 * Shared bookkeeping after any append (click or freehand stroke): harvest the previous owner's
 * completed leg if ownership handed off mid-draw, surface an endpoint-link warning, and advance
 * lastSnapEventId. Ends by committing the new session state.
 */
function finalizeDraftAppend(
  initialSession: PathDrawSession,
  doc: { events: ProgramEvent[] },
  ownerEventId: string,
  draftSegments: CubicSegment[],
  anchor: SnapAnchor | undefined,
) {
  let session = initialSession
  const prevOwnerId = initialSession.eventId
  const prevDraft = initialSession.draftSegments

  if (ownerEventId !== prevOwnerId && prevDraft.length) {
    const completed = truncatePathToFirstTarget(prevOwnerId, prevDraft, doc.events)
    if (completed.length) {
      const snapSession = ensurePathDrawSnapshot(session, prevOwnerId, doc)
      if (snapSession !== session) {
        session = snapSession
        pathDrawSession.set(session)
      }
      updateProgram(
        (d) => ({
          ...d,
          events: repairPathLegsAfterDraw(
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
        }),
        { recordHistory: false },
      )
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

export function draftPathDrawPoint(point: Point, visibleEventIds?: Set<string>) {
  const doc = get(program)
  const session = get(pathDrawSession)
  if (!doc || !session) return

  const event = doc.events.find((e) => e.id === session.eventId)
  if (!event) return

  const anchors = collectSnapAnchorsWithOwners(doc.events, session.eventId, visibleEventIds)
  const { point: snapped, snapped: anchor } = snapToAnchorsWithOwners(point, anchors)

  const { ownerEventId, draftSegments } = appendPathDrawPoint(
    session,
    event,
    snapped,
    anchor,
    doc.events,
  )

  finalizeDraftAppend(session, doc, ownerEventId, draftSegments, anchor)
}

/** Freehand counterpart to draftPathDrawPoint: fits a whole stroke instead of one point. Only
 * the stroke's release point is anchor-snap-checked (see appendFreehandStroke). */
export function draftFreehandStroke(rawPoints: Point[], visibleEventIds?: Set<string>) {
  const doc = get(program)
  const session = get(pathDrawSession)
  if (!doc || !session || rawPoints.length < 2) return

  const event = doc.events.find((e) => e.id === session.eventId)
  if (!event) return

  const anchors = collectSnapAnchorsWithOwners(doc.events, session.eventId, visibleEventIds)
  const { point: snapped, snapped: anchor } = snapToAnchorsWithOwners(
    rawPoints[rawPoints.length - 1],
    anchors,
  )

  const { ownerEventId, draftSegments } = appendFreehandStroke(
    session,
    event,
    rawPoints,
    snapped,
    anchor,
    doc.events,
  )

  finalizeDraftAppend(session, doc, ownerEventId, draftSegments, anchor)
}

export function updatePathDrawHandle(
  segIdx: number,
  which: 'p0' | 'p1' | 'p2' | 'p3',
  point: Point,
  visibleEventIds?: Set<string>,
) {
  const doc = get(program)
  pathDrawSession.update((session) => {
    if (!session || !doc) return session
    const owner = doc.events.find((e) => e.id === session.eventId)
    const anchors = collectSnapAnchorsWithOwners(doc.events, session.eventId, visibleEventIds)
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

registerUiReset(clearPathDrawState)

registerPlacementArmHook(() => disarmPathDrawSession())
