/** Rink path drawing — cubic Bézier segments + anchor snap. */

import { clampToRink, translateEventAnchors } from './placement'
import { isCompiledStepSequence } from '../engine/stepSequence'
import { isCompiledChoreoSequence } from '../engine/choreoSequence'
import { toSvg } from '../rink/coords'
import { fitFreehandStroke } from './curveFit'
import type { CubicSegment, Point, ProgramEvent } from '../types'

import {
  getPathSnapRadiusM,
  PATH_REPAIR_TOLERANCE_M,
  PATH_SNAP_RADIUS_DEFAULT_M,
} from './pathSnapRadius'

/**
 * @deprecated Shipped default only. Every runtime decision must call
 * getPathSnapRadiusM() so it follows the coach's configured radius.
 */
export const SNAP_THRESHOLD_M = PATH_SNAP_RADIUS_DEFAULT_M
export const HANDLE_HIT_M = 1.15

export interface SnapAnchor {
  point: Point
  eventId: string
  role: 'entry' | 'exit'
}

export function eventsByTime(events: ProgramEvent[]): ProgramEvent[] {
  return [...events].sort((a, b) => a.time.startSec - b.time.startSec)
}

export function eventLabel(event: ProgramEvent | undefined): string {
  if (!event) return '—'
  return event.element?.code ?? event.label ?? event.id
}

export function successorEventId(fromId: string, events: ProgramEvent[]): string | null {
  const ordered = eventsByTime(events)
  const idx = ordered.findIndex((e) => e.id === fromId)
  if (idx < 0 || idx >= ordered.length - 1) return null
  return ordered[idx + 1].id
}

export function predecessorEventId(fromId: string, events: ProgramEvent[]): string | null {
  const ordered = eventsByTime(events)
  const idx = ordered.findIndex((e) => e.id === fromId)
  if (idx <= 0) return null
  return ordered[idx - 1].id
}

export function areTimeNeighbors(a: string, b: string, events: ProgramEvent[]): boolean {
  if (a === b) return true
  return successorEventId(a, events) === b || predecessorEventId(a, events) === b
}

export function isEarlier(eventId: string, otherId: string, events: ProgramEvent[]): boolean {
  const ordered = eventsByTime(events)
  const ai = ordered.findIndex((e) => e.id === eventId)
  const bi = ordered.findIndex((e) => e.id === otherId)
  if (ai < 0 || bi < 0) return false
  return ai < bi
}

/** Path curves attach to the earlier event in a pair. */
export function pathOwnerForLink(
  fromEventId: string,
  toEventId: string | undefined,
  events: ProgramEvent[],
): string {
  if (!toEventId || toEventId === fromEventId) return fromEventId
  return isEarlier(fromEventId, toEventId, events) ? fromEventId : toEventId
}

/** True when segments begin at this event's rink anchor (outgoing path). */
export function pathStartsAtOwner(owner: ProgramEvent, segments: CubicSegment[]): boolean {
  if (!segments.length) return false
  const startPos = owner.exit?.pos ?? owner.entry?.pos
  if (!startPos) return false
  const p0 = segments[0].p0
  return Math.hypot(p0.x - startPos.x, p0.y - startPos.y) <= getPathSnapRadiusM()
}

/** Next event on the movement timeline after fromId (skips StSq/ChSq shells). */
export function movementTimeSuccessor(fromId: string, events: ProgramEvent[]): ProgramEvent | null {
  const ordered = eventsByTime(events)
  const idx = ordered.findIndex((e) => e.id === fromId)
  if (idx < 0) return null
  for (let i = idx + 1; i < ordered.length; i++) {
    const e = ordered[i]
    if (e.kind === 'element' && e.element?.type === 'step_sequence') continue
    if (e.kind === 'element' && e.element?.type === 'choreo_sequence') continue
    if (e.kind === 'element' && !e.element) continue
    if (['transition', 'step', 'choreo', 'pose', 'element', 'theatrical'].includes(e.kind)) return e
  }
  return null
}

/** Previous event on the movement timeline before fromId (skips StSq/ChSq shells). */
export function movementTimePredecessor(fromId: string, events: ProgramEvent[]): ProgramEvent | null {
  const ordered = eventsByTime(events)
  const idx = ordered.findIndex((e) => e.id === fromId)
  if (idx <= 0) return null
  for (let i = idx - 1; i >= 0; i--) {
    const e = ordered[i]
    if (e.kind === 'element' && e.element?.type === 'step_sequence') continue
    if (e.kind === 'element' && e.element?.type === 'choreo_sequence') continue
    if (e.kind === 'element' && !e.element) continue
    if (['transition', 'step', 'choreo', 'pose', 'element', 'theatrical'].includes(e.kind)) return e
  }
  return null
}

/** Does eventId already have its own valid, resolved outgoing connection to some other event? */
function hasAnyResolvedOutgoingLeg(eventId: string, events: ProgramEvent[]): boolean {
  const event = events.find((e) => e.id === eventId)
  if (!event?.pathCurve?.segments?.length || !pathStartsAtOwner(event, event.pathCurve.segments)) {
    return false
  }
  const synced = resyncPathEndpointPositions(event, event.pathCurve.segments, events)
  const leg = truncatePathToFirstTarget(eventId, synced, events)
  return snappedLegTarget(eventId, leg, events) != null
}

/**
 * A leg can never resolve backward onto something that already happened before its source —
 * paths are edges that move forward through the program, never back in time (project.md's path
 * model). Nor can it skip past an intervening element that is already wired into the chain via
 * its own resolved outgoing leg: candidate would then have two incoming edges — one from
 * fromId, one from the skipped element's own successor — and project.md is explicit that paths
 * "can't branch." Skipping past an untouched bystander (no leg of its own) remains a real,
 * intentional workflow — see path-snap-radius-test.ts, path-time-conflict-test.ts — this only
 * blocks skipping past a *connected* node.
 */
function isValidLegTarget(fromId: string, candidate: ProgramEvent, events: ProgramEvent[]): boolean {
  const from = events.find((e) => e.id === fromId)
  if (!from) return true
  if (candidate.time.startSec < from.time.startSec) return false
  const between = movementLaneEvents(events).filter(
    (e) =>
      e.id !== from.id &&
      e.id !== candidate.id &&
      e.time.startSec > from.time.startSec &&
      e.time.startSec < candidate.time.startSec,
  )
  return !between.some((mid) => hasAnyResolvedOutgoingLeg(mid.id, events))
}

/** Target element when the leg endpoint is snapped to an anchor (not heuristic). */
export function snappedLegTarget(
  fromId: string,
  legSegments: CubicSegment[],
  events: ProgramEvent[],
  /** Widen only for repairing stored geometry — see PATH_REPAIR_TOLERANCE_M. */
  toleranceM: number = getPathSnapRadiusM(),
): ProgramEvent | null {
  if (!legSegments.length) return null
  const from = events.find((e) => e.id === fromId)
  if (!from) return null
  const synced = resyncPathEndpointPositions(from, legSegments, events)
  const end = synced[synced.length - 1].p3
  const hit = findEventAtAnchorPos(end, events, fromId, toleranceM)
  if (!hit || hit.id === fromId) return null
  return isValidLegTarget(fromId, hit, events) ? hit : null
}

/** Resolve leg target — snap first; optional successor fallback for timeline repair only. */
export function resolvePathLegTarget(
  fromId: string,
  legSegments: CubicSegment[],
  events: ProgramEvent[],
  options?: { allowSuccessorFallback?: boolean },
): ProgramEvent | null {
  const hit = snappedLegTarget(fromId, legSegments, events)
  if (hit) return hit
  if (!options?.allowSuccessorFallback) return null

  const from = events.find((e) => e.id === fromId)
  if (!from || !legSegments.length) return null
  const synced = resyncPathEndpointPositions(from, legSegments, events)
  const end = synced[synced.length - 1].p3
  const next = movementTimeSuccessor(fromId, events)
  if (!next || next.id === fromId) return null
  const nextPos = next.exit?.pos ?? next.entry?.pos
  const fromPos = from.exit?.pos ?? from.entry?.pos
  if (!nextPos || !fromPos) return null
  const distToNext = Math.hypot(end.x - nextPos.x, end.y - nextPos.y)
  const span = Math.hypot(nextPos.x - fromPos.x, nextPos.y - fromPos.y)
  if (span < 0.3) return next
  if (distToNext <= span * 1.15) return next
  return null
}

/** Resolve the source anchor where a leg begins (owner storage vs snapped p0). */
export function resolvePathLegSource(
  storageOwnerId: string,
  legSegments: CubicSegment[],
  events: ProgramEvent[],
  toleranceM: number = PATH_REPAIR_TOLERANCE_M,
): string {
  if (!legSegments.length) return storageOwnerId
  const atStart = findEventAtAnchorPos(legSegments[0].p0, events, undefined, toleranceM)
  return atStart?.id ?? storageOwnerId
}

/** Snap hit when a segment endpoint lands on another element's anchor. */
export function segmentEndsAtElement(
  seg: CubicSegment,
  ownerId: string,
  events: ProgramEvent[],
  toleranceM: number = getPathSnapRadiusM(),
): ProgramEvent | null {
  const hit = findEventAtAnchorPos(seg.p3, events, ownerId, toleranceM)
  if (!hit || hit.id === ownerId) return null
  return isValidLegTarget(ownerId, hit, events) ? hit : null
}
/** Keep segments until the first snap to a different element (allows multi-point curves). */
export function truncatePathToFirstTarget(
  ownerId: string,
  segments: CubicSegment[],
  events: ProgramEvent[],
  toleranceM: number = getPathSnapRadiusM(),
): CubicSegment[] {
  if (!segments.length) return segments
  const leg: CubicSegment[] = []
  for (const seg of segments) {
    leg.push(seg)
    const hit = segmentEndsAtElement(seg, ownerId, events, toleranceM)
    if (hit) return leg
  }
  return segments
}

/** Split a stored path into one segment list per anchor pair (Tw→Ch, Ch→Mo, …). */
export function splitPathIntoLegs(
  ownerId: string,
  segments: CubicSegment[],
  events: ProgramEvent[],
  toleranceM: number = getPathSnapRadiusM(),
): Map<string, CubicSegment[]> {
  const legs = new Map<string, CubicSegment[]>()
  if (!segments.length) return legs

  let fromId = resolvePathLegSource(ownerId, segments, events, toleranceM)
  let legSegs: CubicSegment[] = []

  for (const seg of segments) {
    legSegs.push(seg)
    const hit = segmentEndsAtElement(seg, fromId, events, toleranceM)
    if (!hit) continue
    legs.set(fromId, legSegs)
    fromId = hit.id
    legSegs = []
  }
  if (legSegs.length) {
    // Mid-path boundaries must be a real touch, but the final endpoint of stored
    // geometry may have drifted off its anchor — recover it more forgivingly.
    const hit = snappedLegTarget(
      fromId,
      legSegs,
      events,
      Math.max(toleranceM, PATH_REPAIR_TOLERANCE_M),
    )
    if (hit && hit.id !== fromId) {
      legs.set(fromId, legSegs)
    } else if (!movementTimeSuccessor(fromId, events)) {
      // Nothing has been placed after fromId yet — this is a leg drawn ahead of its
      // target (the "anchor, then draw, then place the next element" workflow), not
      // stale geometry. Keep it so repairPathLegs can harvest it once the next
      // element lands, instead of erasing the coach's strokes on the spot.
      legs.set(fromId, legSegs)
    }
  }
  return legs
}

/**
 * Trailing leg of an owner's outgoing pathCurve that has no resolved target and no
 * placed successor yet — geometry drawn ahead of the next element in the "anchor, draw,
 * place next" workflow, kept by splitPathIntoLegs's harvest-friendly branch instead of
 * being erased. The rink needs to show this leg is waiting, not silently resolved.
 */
export function danglingOutgoingLeg(
  owner: ProgramEvent,
  events: ProgramEvent[],
): CubicSegment[] | null {
  const segments = owner.pathCurve?.segments
  if (!segments?.length || !pathStartsAtOwner(owner, segments)) return null

  const legs = splitPathIntoLegs(owner.id, segments, events)
  const last = [...legs.entries()].pop()
  if (!last) return null
  const [fromId, legSegs] = last
  if (movementTimeSuccessor(fromId, events)) return null

  const hit = snappedLegTarget(
    fromId,
    legSegs,
    events,
    Math.max(getPathSnapRadiusM(), PATH_REPAIR_TOLERANCE_M),
  )
  return hit ? null : legSegs
}

/**
 * Rink point where a dangling leg is waiting for its target. At most one exists at a
 * time — only the trailing movement-lane event can lack a placed successor — so newly
 * staged elements can default straight there instead of the generic staging band.
 */
export function danglingLegTargetPoint(events: ProgramEvent[]): Point | null {
  const movement = movementLaneEvents(events)
  const last = movement[movement.length - 1]
  if (!last) return null
  const leg = danglingOutgoingLeg(last, events)
  if (!leg?.length) return null
  return leg[leg.length - 1].p3
}

/** Event id if this element owns an outgoing pathCurve starting at its anchor. */
export function outgoingPathOwnerId(eventId: string, events: ProgramEvent[]): string | null {
  const self = events.find((e) => e.id === eventId)
  if (!self?.pathCurve?.segments?.length) return null
  return pathStartsAtOwner(self, self.pathCurve.segments) ? eventId : null
}

/** Storage owner when another event's path ends at this anchor. */
export function incomingPathOwnerId(eventId: string, events: ProgramEvent[]): string | null {
  const self = events.find((e) => e.id === eventId)
  if (!self) return null

  for (const e of events) {
    if (e.id === eventId || !e.pathCurve?.segments?.length) continue
    if (!pathStartsAtOwner(e, e.pathCurve.segments)) continue
    const legs = splitPathIntoLegs(e.id, e.pathCurve.segments, events)
    for (const [fromId, segs] of legs) {
      const last = segs[segs.length - 1]
      const hit = snappedLegTarget(fromId, segs, events)
      if (hit?.id === eventId) return e.id
    }
  }
  return null
}

/**
 * One pathCurve per anchor pair — split legacy multi-leg chains onto each from-event.
 */
export function normalizePathStorage(events: ProgramEvent[]): ProgramEvent[] {
  const legByOwner = new Map<string, CubicSegment[]>()
  const touched = new Set<string>()

  for (const e of events) {
    if (!e.pathCurve?.segments?.length) continue
    touched.add(e.id)
    const synced = resyncPathEndpointPositions(e, e.pathCurve.segments, events)
    if (!pathStartsAtOwner(e, synced)) continue
    const legs = splitPathIntoLegs(e.id, synced, events)
    for (const [fromId, segs] of legs) {
      if (segs.length) legByOwner.set(fromId, segs)
    }
  }

  return events.map((e) => {
    const segs = legByOwner.get(e.id)
    if (segs?.length) {
      return { ...e, pathCurve: { kind: 'bezier' as const, segments: segs }, path: undefined }
    }
    if (touched.has(e.id)) {
      return { ...e, pathCurve: undefined, path: undefined }
    }
    return e
  })
}

/** Remove stored legs that start at or snap to eventId. */
export function clearPathsTouchingAnchor(events: ProgramEvent[], eventId: string): ProgramEvent[] {
  let result = events.map((e) =>
    e.id === eventId ? { ...e, pathCurve: undefined, path: undefined } : e,
  )

  result = result.map((e) => {
    if (!e.pathCurve?.segments?.length) return e
    if (!pathStartsAtOwner(e, e.pathCurve.segments)) {
      return { ...e, pathCurve: undefined, path: undefined }
    }
    const synced = resyncPathEndpointPositions(e, e.pathCurve.segments, result)
    const legs = splitPathIntoLegs(e.id, synced, result)
    const kept: CubicSegment[] = []
    for (const [fromId, segs] of legs) {
      if (fromId === eventId) continue
      const target = snappedLegTarget(fromId, segs, result)
      if (target?.id === eventId) continue
      kept.push(...segs)
    }
    if (!kept.length) return { ...e, pathCurve: undefined, path: undefined }
    return { ...e, pathCurve: { kind: 'bezier', segments: kept }, path: undefined }
  })

  return result
}

/** Clear outgoing path on eventId, or the incoming leg that ends here. */
export function clearPathForAnchor(events: ProgramEvent[], eventId: string): ProgramEvent[] {
  return clearPathsTouchingAnchor(events, eventId)
}

/**
 * Clear only eventId's own outgoing leg — each element owns the path that follows it, so
 * a "Delete path" on this element must never reach back and remove its predecessor's leg
 * (that leg belongs to whichever element owns it, not to this one).
 */
export function clearOwnOutgoingPath(events: ProgramEvent[], eventId: string): ProgramEvent[] {
  return events.map((e) => (e.id === eventId ? { ...e, pathCurve: undefined, path: undefined } : e))
}

const PATH_EVIDENCE_M = 3

function anchorPoint(event: ProgramEvent): Point | null {
  return event.exit?.pos ?? event.entry?.pos ?? null
}

function isMovementLaneEvent(event: ProgramEvent, events: ProgramEvent[]): boolean {
  if (isCompiledStepSequence(event, events)) return false
  if (isCompiledChoreoSequence(event, events)) return false
  if (event.kind === 'element' && event.element?.type === 'step_sequence') return false
  if (event.kind === 'element' && event.element?.type === 'choreo_sequence') return false
  if (event.kind === 'element' && !event.element) return false
  return ['transition', 'step', 'choreo', 'pose', 'element', 'theatrical'].includes(event.kind)
}

export function movementLaneEvents(events: ProgramEvent[]): ProgramEvent[] {
  return eventsByTime(events).filter((e) => isMovementLaneEvent(e, events))
}

function hasResolvedLeg(fromId: string, toId: string, events: ProgramEvent[]): boolean {
  const from = events.find((e) => e.id === fromId)
  if (!from?.pathCurve?.segments?.length || !pathStartsAtOwner(from, from.pathCurve.segments)) {
    return false
  }
  const synced = resyncPathEndpointPositions(from, from.pathCurve.segments, events)
  const leg = truncatePathToFirstTarget(fromId, synced, events)
  return snappedLegTarget(fromId, leg, events, PATH_REPAIR_TOLERANCE_M)?.id === toId
}

function findStoredLeg(
  fromId: string,
  toId: string,
  events: ProgramEvent[],
): CubicSegment[] | null {
  for (const e of events) {
    if (!e.pathCurve?.segments?.length) continue
    const synced = resyncPathEndpointPositions(e, e.pathCurve.segments, events)
    const legs = splitPathIntoLegs(e.id, synced, events)
    for (const [fid, segs] of legs) {
      if (fid === fromId && snappedLegTarget(fid, segs, events, PATH_REPAIR_TOLERANCE_M)?.id === toId)
        return segs
    }
  }
  return null
}

/** Pull a drawn sub-chain from any storage owner when endpoints aim at from→to. */
export function harvestLegBetween(
  from: ProgramEvent,
  to: ProgramEvent,
  events: ProgramEvent[],
): CubicSegment[] | null {
  const fromPos = anchorPoint(from)
  const toPos = anchorPoint(to)
  if (!fromPos || !toPos) return null

  let best: { segs: CubicSegment[]; score: number } | null = null

  for (const e of events) {
    const all = e.pathCurve?.segments ?? []
    for (let i = 0; i < all.length; i++) {
      if (Math.hypot(all[i].p0.x - fromPos.x, all[i].p0.y - fromPos.y) > PATH_EVIDENCE_M) continue
      for (let j = i; j < all.length; j++) {
        const collected = all.slice(i, j + 1).map((s) => ({
          p0: { ...s.p0 },
          p1: { ...s.p1 },
          p2: { ...s.p2 },
          p3: { ...s.p3 },
        }))
        const endDist = Math.hypot(
          collected[collected.length - 1].p3.x - toPos.x,
          collected[collected.length - 1].p3.y - toPos.y,
        )
        // Evidence, not a scavenger hunt: a fragment whose start happens to be near fromPos but
        // whose far end drifts well past toPos isn't proof it was ever meant for this pair —
        // without this bound the "best of what's on offer" is still selected even when nothing
        // on offer is actually close, silently grafting an unrelated element's curve onto
        // whatever the coach just dragged nearby.
        if (endDist > PATH_EVIDENCE_M) continue
        const score = Math.hypot(collected[0].p0.x - fromPos.x, collected[0].p0.y - fromPos.y) + endDist
        if (score < (best?.score ?? Infinity)) best = { segs: collected, score }
      }
    }
  }
  return best?.segs ?? null
}

function snapLegToTarget(
  from: ProgramEvent,
  segments: CubicSegment[],
  to: ProgramEvent,
  events: ProgramEvent[],
): CubicSegment[] {
  const synced = resyncPathEndpointPositions(from, segments, events)
  const leg = truncatePathToFirstTarget(from.id, synced, events)
  if (!leg.length) return leg
  const toPos = anchorPoint(to)
  if (!toPos) return leg
  const next = leg.map((seg) => ({ ...seg, p0: { ...seg.p0 }, p1: { ...seg.p1 }, p2: { ...seg.p2 }, p3: { ...seg.p3 } }))
  const last = next[next.length - 1]
  const dx = toPos.x - last.p3.x
  const dy = toPos.y - last.p3.y
  last.p3 = clampToRink(toPos)
  // p2 is a curve-shaping handle, not a physical position — don't clamp it to the rink.
  last.p2 = { x: last.p2.x + dx, y: last.p2.y + dy }
  return next
}

function assignLegTo(
  fromId: string,
  toId: string,
  segments: CubicSegment[],
  events: ProgramEvent[],
): ProgramEvent[] {
  const from = events.find((e) => e.id === fromId)
  const to = events.find((e) => e.id === toId)
  if (!from || !to || !segments.length) return events

  const final = snapLegToTarget(from, segments, to, events)

  return events.map((e) => {
    if (e.id === fromId) {
      return { ...e, pathCurve: { kind: 'bezier' as const, segments: final }, path: undefined }
    }
    if (!e.pathCurve?.segments?.length || e.id === fromId) return e
    const synced = resyncPathEndpointPositions(e, e.pathCurve.segments, events)
    const legs = splitPathIntoLegs(e.id, synced, events)
    const orphan = legs.get(fromId)
    if (!orphan) return e
    const target = snappedLegTarget(fromId, orphan, events, PATH_REPAIR_TOLERANCE_M)
    if (target?.id !== toId) return e
    legs.delete(fromId)
    const merged = [...legs.values()].flat()
    if (!merged.length) return { ...e, pathCurve: undefined, path: undefined }
    return { ...e, pathCurve: { kind: 'bezier' as const, segments: merged }, path: undefined }
  })
}

/**
 * Fix stale path storage (wrong owner, missed snap, legacy chains) — runs on load/save.
 * Avoids delete-and-re-add when anchors drifted or legs were orphaned.
 */
export function repairPathLegs(
  events: ProgramEvent[],
  options?: { harvestInferredLegs?: boolean },
): ProgramEvent[] {
  const harvestInferred = options?.harvestInferredLegs !== false
  let result = normalizePathStorage(events)
  const movement = movementLaneEvents(result)

  for (let i = 0; i < movement.length - 1; i++) {
    const from = movement[i]
    const to = movement[i + 1]
    if (hasResolvedLeg(from.id, to.id, result)) continue
    // from already connects onward to something off the movement lane (an StSq/ChSq shell the
    // coach routed through) — rewiring it to `to` would erase that leg.
    if (hasAnyResolvedOutgoingLeg(from.id, result)) continue

    const stored = findStoredLeg(from.id, to.id, result)
    if (stored) {
      result = assignLegTo(from.id, to.id, stored, result)
      continue
    }

    if (!harvestInferred) continue

    const harvested = harvestLegBetween(from, to, result)
    if (harvested) {
      result = assignLegTo(from.id, to.id, harvested, result)
    }
  }

  return normalizePathStorage(result)
}

/** Straight Bézier leg between movement-lane neighbors when none exists yet. */
export function autoConnectPathLeg(newEventId: string, events: ProgramEvent[]): ProgramEvent[] {
  const newer = events.find((e) => e.id === newEventId)
  const pred = movementTimePredecessor(newEventId, events)
  if (!newer || !pred) return events
  if (hasResolvedLeg(pred.id, newer.id, events)) return events
  // pred's leg already lands on a lane-skipped element (e.g. StSq): leave it, don't overwrite.
  if (hasAnyResolvedOutgoingLeg(pred.id, events)) return events
  const fromPos = anchorPoint(pred)
  const toPos = anchorPoint(newer)
  if (!fromPos || !toPos) return events
  const segments = appendBezierSegment([], fromPos, toPos, {
    startFacing: pred.exit?.facing ?? pred.entry?.facing,
    endFacing: newer.entry?.facing ?? newer.exit?.facing,
  })
  return assignLegTo(pred.id, newer.id, segments, events)
}

export function collectSnapAnchors(events: ProgramEvent[], excludeId?: string): Point[] {
  return collectSnapAnchorsWithOwners(events, excludeId).map((a) => a.point)
}

/**
 * `allowedIds`, when given, restricts snap targets to that set — used to keep path drawing
 * from snapping onto elements hidden by an active chapter filter (they have no marker on the
 * rink to explain a snap, and the coach can't verify what they'd be connecting to).
 */
export function collectSnapAnchorsWithOwners(
  events: ProgramEvent[],
  excludeId?: string,
  allowedIds?: Set<string>,
): SnapAnchor[] {
  const anchors: SnapAnchor[] = []
  for (const e of events) {
    if (e.id === excludeId) continue
    if (allowedIds && !allowedIds.has(e.id)) continue
    if (isCompiledStepSequence(e, events)) continue
    if (isCompiledChoreoSequence(e, events)) continue
    if (e.entry?.pos) anchors.push({ point: e.entry.pos, eventId: e.id, role: 'entry' })
    if (e.exit?.pos) anchors.push({ point: e.exit.pos, eventId: e.id, role: 'exit' })
  }
  return anchors
}

export function snapToAnchors(pos: Point, anchors: Point[]): Point {
  return snapToAnchorsWithOwners(
    pos,
    anchors.map((point) => ({ point, eventId: '', role: 'entry' as const })),
  ).point
}

export function snapToAnchorsWithOwners(
  pos: Point,
  anchors: SnapAnchor[],
): { point: Point; snapped?: SnapAnchor } {
  const clamped = clampToRink(pos)
  let best: { d: number; anchor: SnapAnchor } | null = null
  for (const anchor of anchors) {
    const d = Math.hypot(clamped.x - anchor.point.x, clamped.y - anchor.point.y)
    if (d <= getPathSnapRadiusM() && (!best || d < best.d)) best = { d, anchor }
  }
  if (!best) return { point: clamped }
  return { point: clampToRink(best.anchor.point), snapped: best.anchor }
}

export function checkEndpointLink(
  fromEventId: string,
  toEventId: string | undefined,
  events: ProgramEvent[],
): { ok: boolean; message?: string } {
  if (!toEventId || toEventId === fromEventId) return { ok: true }
  if (areTimeNeighbors(fromEventId, toEventId, events)) return { ok: true }
  const ordered = eventsByTime(events)
  const to = ordered.find((e) => e.id === toEventId)
  const nextId = successorEventId(fromEventId, events)
  return {
    ok: false,
    message: `Snaps to ${eventLabel(to)} — expected adjacent event is ${eventLabel(ordered.find((e) => e.id === nextId)) ?? 'none'}`,
  }
}

/** Event whose entry/exit anchor is at this rink position (path endpoint snap). */
export function findEventAtAnchorPos(
  pos: Point,
  events: ProgramEvent[],
  excludeId?: string,
  thresholdM = getPathSnapRadiusM(),
): ProgramEvent | null {
  let best: { d: number; event: ProgramEvent } | null = null
  for (const e of events) {
    if (e.id === excludeId) continue
    for (const p of [e.entry?.pos, e.exit?.pos]) {
      if (!p) continue
      const d = Math.hypot(p.x - pos.x, p.y - pos.y)
      if (d <= thresholdM && (!best || d < best.d)) best = { d, event: e }
    }
  }
  return best?.event ?? null
}

/** After undo/edit, recover the last snapped event along a draft path chain. */
export function lastSnapEventIdInDraft(
  segments: CubicSegment[],
  startEventId: string,
  events: ProgramEvent[],
): string {
  if (!segments.length) return startEventId
  const lastPos = segments[segments.length - 1].p3
  return findEventAtAnchorPos(lastPos, events, undefined, getPathSnapRadiusM())?.id ?? startEventId
}

export interface PathDrawAppendInput {
  eventId: string
  draftSegments: CubicSegment[]
}

export interface PathDrawAppendResult {
  ownerEventId: string
  draftSegments: CubicSegment[]
}

/** Append a path point; one leg per pair — new target starts a fresh path on that anchor. */
export function appendPathDrawPoint(
  session: PathDrawAppendInput,
  drawEvent: ProgramEvent,
  snappedPoint: Point,
  anchor: SnapAnchor | undefined,
  events: ProgramEvent[],
): PathDrawAppendResult {
  const anchorId = anchor?.eventId
  const drawId = session.eventId

  const lastSeg = session.draftSegments[session.draftSegments.length - 1]
  const legEnd =
    lastSeg != null
      ? findEventAtAnchorPos(lastSeg.p3, events, drawId, getPathSnapRadiusM())
      : null

  if (legEnd && anchorId && anchorId !== legEnd.id) {
    const fromEvent = events.find((e) => e.id === legEnd.id) ?? drawEvent
    const startRef = fromEvent.exit?.pos ?? fromEvent.entry?.pos
    const draftSegments = appendBezierSegment([], startRef, snappedPoint, {
      startFacing: fromEvent.exit?.facing ?? fromEvent.entry?.facing,
      endFacing: facingAtAnchor(events, anchor),
    })
    return { ownerEventId: legEnd.id, draftSegments }
  }

  if (anchorId && anchorId !== drawId && isEarlier(anchorId, drawId, events)) {
    const earlier = events.find((e) => e.id === anchorId)!
    const later = drawEvent
    const startRef = earlier.exit?.pos ?? earlier.entry?.pos
    const endPoint = clampToRink(later.entry?.pos ?? later.exit?.pos ?? snappedPoint)
    const base = [...(earlier.pathCurve?.segments ?? [])]
    const merged = appendBezierSegment(base, startRef, endPoint, {
      startFacing: earlier.exit?.facing ?? earlier.entry?.facing,
      endFacing: later.entry?.facing ?? later.exit?.facing,
    })
    const draftSegments = truncatePathToFirstTarget(anchorId, merged, events)
    return { ownerEventId: anchorId, draftSegments }
  }

  const ownerId = pathOwnerForLink(drawId, anchorId, events)
  const ownerEvent = events.find((e) => e.id === ownerId) ?? drawEvent
  let baseSegments = session.draftSegments
  if (ownerId !== drawId) {
    const existing = ownerEvent.pathCurve?.segments ?? []
    baseSegments = existing.length
      ? truncatePathToFirstTarget(ownerId, existing, events)
      : []
  }

  const startRef = ownerEvent.exit?.pos ?? ownerEvent.entry?.pos
  const startFacing = ownerEvent.exit?.facing ?? ownerEvent.entry?.facing
  const endFacing = facingAtAnchor(events, anchor)
  const merged = appendBezierSegment(baseSegments, startRef, snappedPoint, {
    startFacing,
    endFacing,
  })
  return { ownerEventId: ownerId, draftSegments: merged }
}

/** Outward start-tangent for a fresh append: continues the last segment if there is one. */
function startTangentFor(baseSegments: CubicSegment[], startFacing: number | undefined): Point | undefined {
  const prev = baseSegments[baseSegments.length - 1]
  if (prev) return outboundTangent(prev)
  return startFacing != null ? facingToUnit(startFacing) : undefined
}

function optionalFacingUnit(facingDeg: number | undefined): Point | undefined {
  return facingDeg != null ? facingToUnit(facingDeg) : undefined
}

/**
 * Freehand counterpart to appendPathDrawPoint: same ownership/snap decision (only the stroke's
 * *release point* is anchor-checked — an interior point passing near another element's anchor is
 * v1-out-of-scope), but fits the whole stroke to a handful of smooth Bézier segments instead of
 * appending one.
 */
export function appendFreehandStroke(
  session: PathDrawAppendInput,
  drawEvent: ProgramEvent,
  rawPoints: Point[],
  snappedPoint: Point,
  anchor: SnapAnchor | undefined,
  events: ProgramEvent[],
): PathDrawAppendResult {
  const anchorId = anchor?.eventId
  const drawId = session.eventId

  const lastSeg = session.draftSegments[session.draftSegments.length - 1]
  const legEnd =
    lastSeg != null
      ? findEventAtAnchorPos(lastSeg.p3, events, drawId, getPathSnapRadiusM())
      : null

  if (legEnd && anchorId && anchorId !== legEnd.id) {
    const fromEvent = events.find((e) => e.id === legEnd.id) ?? drawEvent
    const startRef = fromEvent.exit?.pos ?? fromEvent.entry?.pos
    const startFacing = fromEvent.exit?.facing ?? fromEvent.entry?.facing
    const draftSegments = fitFreehandStroke(rawPoints, startRef ?? snappedPoint, snappedPoint, {
      start: startTangentFor([], startFacing),
      end: optionalFacingUnit(facingAtAnchor(events, anchor)),
    })
    return { ownerEventId: legEnd.id, draftSegments }
  }

  if (anchorId && anchorId !== drawId && isEarlier(anchorId, drawId, events)) {
    const earlier = events.find((e) => e.id === anchorId)!
    const later = drawEvent
    const startRef = earlier.exit?.pos ?? earlier.entry?.pos
    const endPoint = clampToRink(later.entry?.pos ?? later.exit?.pos ?? snappedPoint)
    const base = [...(earlier.pathCurve?.segments ?? [])]
    const startFacing = earlier.exit?.facing ?? earlier.entry?.facing
    const endFacing = later.entry?.facing ?? later.exit?.facing
    const fitted = fitFreehandStroke(rawPoints, startRef ?? endPoint, endPoint, {
      start: startTangentFor(base, startFacing),
      end: optionalFacingUnit(endFacing),
    })
    const merged = [...base, ...fitted]
    const draftSegments = truncatePathToFirstTarget(anchorId, merged, events)
    return { ownerEventId: anchorId, draftSegments }
  }

  const ownerId = pathOwnerForLink(drawId, anchorId, events)
  const ownerEvent = events.find((e) => e.id === ownerId) ?? drawEvent
  let baseSegments = session.draftSegments
  if (ownerId !== drawId) {
    const existing = ownerEvent.pathCurve?.segments ?? []
    baseSegments = existing.length
      ? truncatePathToFirstTarget(ownerId, existing, events)
      : []
  }

  const startRef = ownerEvent.exit?.pos ?? ownerEvent.entry?.pos
  const startFacing = ownerEvent.exit?.facing ?? ownerEvent.entry?.facing
  const endFacing = facingAtAnchor(events, anchor)
  const p0 = baseSegments.length ? baseSegments[baseSegments.length - 1].p3 : (startRef ?? snappedPoint)
  const fitted = fitFreehandStroke(rawPoints, p0, snappedPoint, {
    start: startTangentFor(baseSegments, startFacing),
    end: optionalFacingUnit(endFacing),
  })
  return { ownerEventId: ownerId, draftSegments: [...baseSegments, ...fitted] }
}

/** Rink axes: 0° = +x (long), 90° = +y (short). Matches step-seq facing in fixtures. */
export function facingToUnit(facingDeg: number): Point {
  const rad = (facingDeg * Math.PI) / 180
  return { x: Math.cos(rad), y: Math.sin(rad) }
}

function normalize(dx: number, dy: number): Point {
  const mag = Math.hypot(dx, dy)
  if (mag < 1e-6) return { x: 1, y: 0 }
  return { x: dx / mag, y: dy / mag }
}

function chordUnit(p0: Point, p3: Point): Point {
  return normalize(p3.x - p0.x, p3.y - p0.y)
}

export function outboundTangent(seg: CubicSegment): Point {
  return normalize(seg.p3.x - seg.p2.x, seg.p3.y - seg.p2.y)
}

function handleLength(p0: Point, p3: Point): number {
  const dist = Math.hypot(p3.x - p0.x, p3.y - p0.y)
  return Math.min(8, Math.max(1.2, dist * 0.38))
}

export function tangentHandles(
  p0: Point,
  p3: Point,
  options?: {
    startFacing?: number
    endFacing?: number
    prevSegment?: CubicSegment
  },
): { p1: Point; p2: Point } {
  const len = handleLength(p0, p3)
  const chord = chordUnit(p0, p3)

  let t0: Point
  if (options?.prevSegment) {
    t0 = outboundTangent(options.prevSegment)
  } else if (options?.startFacing != null) {
    t0 = facingToUnit(options.startFacing)
  } else {
    t0 = chord
  }

  let t1: Point
  if (options?.endFacing != null) {
    t1 = facingToUnit(options.endFacing)
  } else {
    t1 = chord
  }

  // Handles are curve-shaping math, not physical ice positions — a tangent-consistent handle
  // near the boards routinely needs to point past the rink edge to shape the curve correctly.
  return {
    p1: { x: p0.x + t0.x * len, y: p0.y + t0.y * len },
    p2: { x: p3.x - t1.x * len, y: p3.y - t1.y * len },
  }
}

export function facingAtAnchor(
  events: ProgramEvent[],
  anchor?: SnapAnchor,
): number | undefined {
  if (!anchor) return undefined
  const ev = events.find((e) => e.id === anchor.eventId)
  if (!ev) return undefined
  const state = anchor.role === 'entry' ? ev.entry : ev.exit
  return state?.facing
}

export function appendBezierSegment(
  segments: CubicSegment[],
  startRef: Point | undefined,
  point: Point,
  options?: { startFacing?: number; endFacing?: number },
): CubicSegment[] {
  const p3 = clampToRink(point)
  const prev = segments.length > 0 ? segments[segments.length - 1] : undefined
  const p0 = prev ? prev.p3 : clampToRink(startRef ?? p3)
  const { p1, p2 } = tangentHandles(p0, p3, {
    startFacing: prev ? undefined : options?.startFacing,
    endFacing: options?.endFacing,
    prevSegment: prev,
  })
  return [...segments, { p0, p1, p2, p3 }]
}

export function appendBezierPoint(
  event: ProgramEvent,
  point: Point,
  options?: { endFacing?: number },
): { pathCurve: { kind: 'bezier'; segments: CubicSegment[] } } {
  const startFacing = event.exit?.facing ?? event.entry?.facing
  const startRef = event.exit?.pos ?? event.entry?.pos
  const segments = appendBezierSegment(event.pathCurve?.segments ?? [], startRef, point, {
    startFacing,
    endFacing: options?.endFacing,
  })
  return { pathCurve: { kind: 'bezier', segments } }
}

export function hitTestPathHandle(
  segments: CubicSegment[],
  pos: Point,
  thresholdM = HANDLE_HIT_M,
): { segIdx: number; which: 'p1' | 'p2' } | null {
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i]
    for (const which of ['p1', 'p2'] as const) {
      const p = seg[which]
      if (Math.hypot(pos.x - p.x, pos.y - p.y) <= thresholdM) {
        return { segIdx: i, which }
      }
    }
  }
  return null
}

/** Nearest control within threshold — bend handles win when closer than endpoints. */
export function hitTestPathControl(
  segments: CubicSegment[],
  pos: Point,
  thresholdM = HANDLE_HIT_M,
): { segIdx: number; which: 'p0' | 'p1' | 'p2' | 'p3' } | null {
  type Hit = { segIdx: number; which: 'p0' | 'p1' | 'p2' | 'p3'; d: number }
  let best: Hit | undefined

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const candidates: Array<[number, Hit['which'], Point]> = [
      [i, 'p1', seg.p1],
      [i, 'p2', seg.p2],
      [i, 'p3', seg.p3],
    ]
    if (i === 0) candidates.unshift([0, 'p0', seg.p0])
    for (const [segIdx, which, point] of candidates) {
      const d = Math.hypot(pos.x - point.x, pos.y - point.y)
      if (d <= thresholdM && (best === undefined || d < best.d)) {
        best = { segIdx, which, d }
      }
    }
  }

  if (best === undefined) return null
  return { segIdx: best.segIdx, which: best.which }
}

function cloneSegments(segments: CubicSegment[]): CubicSegment[] {
  return segments.map((s) => ({
    p0: { ...s.p0 },
    p1: { ...s.p1 },
    p2: { ...s.p2 },
    p3: { ...s.p3 },
  }))
}

export interface PathEndpointLink {
  ownerEventId: string
  segIdx: number
  end: 'p0' | 'p3'
  anchorEventId: string
  anchorRole: 'entry' | 'exit'
}

/** Re-seat snapped endpoints only; preserve bend handles (no tangent re-derive). */
export function resyncPathEndpointPositions(
  owner: ProgramEvent,
  segments: CubicSegment[],
  events: ProgramEvent[],
): CubicSegment[] {
  if (!segments.length) return segments
  const segs = cloneSegments(segments)
  const anchors = collectSnapAnchorsWithOwners(events, owner.id)

  const startPos = owner.exit?.pos ?? owner.entry?.pos
  if (startPos) {
    shiftBezierEndpoint(segs[0], 'p0', startPos)
  }

  // This runs on every document update (normalizePathStorage -> applySequenceSync ->
  // updateProgram), so it's the one place that actually decides where every stored segment
  // endpoint sits — every higher-level guard is downstream of it and can't undo a bad snap
  // baked in here. An internal freehand waypoint that numerically coincides with some
  // unrelated (non-adjacent, or backward-in-time) element's anchor must never be treated as
  // touching it, or that element's later moves silently warp a curve it has nothing to do
  // with (see the Attitude/CoSp2 repro: an internal midpoint exactly matched a spin's old
  // position, and the spin's own moves kept dragging that unrelated segment along with it).
  let fromId = owner.id
  for (let i = 0; i < segs.length; i++) {
    const { point, snapped } = snapToAnchorsWithOwners(segs[i].p3, anchors)
    const candidate = snapped ? events.find((e) => e.id === snapped.eventId) : undefined
    const valid = candidate && isValidLegTarget(fromId, candidate, events)
    shiftBezierEndpoint(segs[i], 'p3', valid ? point : clampToRink(segs[i].p3))
    if (valid && candidate) fromId = candidate.id
    if (i + 1 < segs.length) {
      segs[i + 1].p0 = segs[i].p3
    }
  }
  return segs
}

/** Snapped Bézier endpoints across all stored paths (topology before a rink move). */
export function collectPathEndpointLinks(events: ProgramEvent[]): PathEndpointLink[] {
  const links: PathEndpointLink[] = []
  for (const owner of events) {
    const segs = owner.pathCurve?.segments
    if (!segs?.length) continue
    const anchors = collectSnapAnchorsWithOwners(events, owner.id)

    const startPos = owner.exit?.pos ?? owner.entry?.pos
    const p0AtOwner =
      startPos != null &&
      Math.hypot(segs[0].p0.x - startPos.x, segs[0].p0.y - startPos.y) <= getPathSnapRadiusM()

    if (p0AtOwner) {
      links.push({
        ownerEventId: owner.id,
        segIdx: 0,
        end: 'p0',
        anchorEventId: owner.id,
        anchorRole: owner.exit?.pos ? 'exit' : 'entry',
      })
    } else {
      const snap0 = snapToAnchorsWithOwners(segs[0].p0, anchors)
      const candidate0 = snap0.snapped && events.find((e) => e.id === snap0.snapped!.eventId)
      // p0 is where this leg starts, so whatever it's snapped to must not sit chronologically
      // after the owner it's feeding into — a live drag passing near a much-later element must
      // not retroactively rewrite this leg's origin onto it.
      if (candidate0 && isValidLegTarget(candidate0.id, owner, events)) {
        links.push({
          ownerEventId: owner.id,
          segIdx: 0,
          end: 'p0',
          anchorEventId: snap0.snapped!.eventId,
          anchorRole: snap0.snapped!.role,
        })
      }
    }

    for (let i = 0; i < segs.length; i++) {
      const snap3 = snapToAnchorsWithOwners(segs[i].p3, anchors)
      if (!snap3.snapped) continue
      // segIdx 0's leg starts at the owner; a later segment starts wherever the prior one
      // ended, so find that leg's true source — a live drag near a much-earlier element's
      // curve must not retroactively snap that curve's endpoint backward onto it.
      const legSourceId =
        i === 0
          ? owner.id
          : (findEventAtAnchorPos(segs[i].p0, events, undefined, getPathSnapRadiusM())?.id ?? owner.id)
      const candidate3 = events.find((e) => e.id === snap3.snapped!.eventId)
      if (!candidate3 || !isValidLegTarget(legSourceId, candidate3, events)) continue
      links.push({
        ownerEventId: owner.id,
        segIdx: i,
        end: 'p3',
        anchorEventId: snap3.snapped.eventId,
        anchorRole: snap3.snapped.role,
      })
    }
  }
  return links
}

function anchorPosForLink(
  events: ProgramEvent[],
  link: PathEndpointLink,
): Point | null {
  const event = events.find((e) => e.id === link.anchorEventId)
  if (!event) return null
  return link.anchorRole === 'entry' ? (event.entry?.pos ?? null) : (event.exit?.pos ?? null)
}

function shiftBezierEndpoint(seg: CubicSegment, end: 'p0' | 'p3', newPoint: Point) {
  const target = clampToRink(newPoint)
  if (end === 'p3') {
    const dx = target.x - seg.p3.x
    const dy = target.y - seg.p3.y
    seg.p3 = target
    // p2 is the handle, not a physical position — translate with its anchor, don't clamp it.
    seg.p2 = { x: seg.p2.x + dx, y: seg.p2.y + dy }
    return
  }
  const dx = target.x - seg.p0.x
  const dy = target.y - seg.p0.y
  seg.p0 = target
  seg.p1 = { x: seg.p1.x + dx, y: seg.p1.y + dy }
}

/** Re-seat only linked endpoints; bend handles move with their anchor, never re-derived. */
export function applyPathEndpointLinks(
  events: ProgramEvent[],
  links: PathEndpointLink[],
): ProgramEvent[] {
  if (!links.length) return events

  const byOwner = new Map<string, PathEndpointLink[]>()
  for (const link of links) {
    const list = byOwner.get(link.ownerEventId) ?? []
    list.push(link)
    byOwner.set(link.ownerEventId, list)
  }

  return events.map((owner) => {
    const segs = owner.pathCurve?.segments
    const ownerLinks = byOwner.get(owner.id)
    if (!segs?.length || !ownerLinks?.length) return owner

    const next = cloneSegments(segs)
    for (const link of ownerLinks) {
      const pt = anchorPosForLink(events, link)
      if (!pt) continue
      const seg = next[link.segIdx]
      if (!seg) continue
      shiftBezierEndpoint(seg, link.end, pt)
      if (link.end === 'p3' && link.segIdx + 1 < next.length) {
        next[link.segIdx + 1].p0 = seg.p3
      }
    }
    return { ...owner, pathCurve: { kind: 'bezier', segments: next } }
  })
}

/** Rink drag: move anchors, then update only path legs snapped to moved or neighbor events. */
export function moveEventOnRinkPreservingPaths(
  events: ProgramEvent[],
  movedId: string,
  anchorPos: Point,
): ProgramEvent[] {
  const links = collectPathEndpointLinks(events)
  const moved = events.map((e) => {
    if (e.id !== movedId) return e
    return { ...e, ...translateEventAnchors(e, anchorPos) }
  })
  return applyPathEndpointLinks(moved, links)
}

/** Re-anchor path start + snapped endpoints to current element anchors. */
export function resyncPathSegments(
  owner: ProgramEvent,
  segments: CubicSegment[],
  events: ProgramEvent[],
): CubicSegment[] {
  if (!segments.length) return segments
  const segs = cloneSegments(segments)
  const anchors = collectSnapAnchorsWithOwners(events, owner.id)

  const startPos = owner.exit?.pos ?? owner.entry?.pos
  if (startPos) segs[0].p0 = clampToRink(startPos)

  // Same guard as resyncPathEndpointPositions — an internal freehand waypoint that merely
  // coincides in position with an unrelated (non-adjacent, or backward-in-time) element must
  // never be treated as touching it.
  let fromId = owner.id
  for (let i = 0; i < segs.length; i++) {
    const { point, snapped } = snapToAnchorsWithOwners(segs[i].p3, anchors)
    const candidate = snapped ? events.find((e) => e.id === snapped.eventId) : undefined
    const valid = candidate && isValidLegTarget(fromId, candidate, events)
    const p3 = valid ? point : clampToRink(segs[i].p3)
    segs[i].p3 = p3
    const prev = i > 0 ? segs[i - 1] : undefined
    const { p1, p2 } = tangentHandles(segs[i].p0, p3, {
      startFacing: i === 0 ? (owner.exit?.facing ?? owner.entry?.facing) : undefined,
      endFacing: valid && snapped ? facingAtAnchor(events, snapped) : undefined,
      prevSegment: prev,
    })
    segs[i].p1 = p1
    segs[i].p2 = p2
    if (valid && candidate) fromId = candidate.id
    if (i + 1 < segs.length) segs[i + 1].p0 = p3
  }
  return segs
}

export function resyncPathEndpointSnaps(events: ProgramEvent[]): ProgramEvent[] {
  return events.map((e) => {
    if (!e.pathCurve?.segments?.length) return e
    const segments = resyncPathSegments(e, e.pathCurve.segments, events)
    return { ...e, pathCurve: { kind: 'bezier', segments } }
  })
}

/** Storage owner for edit/clear — outgoing path on self, else incoming leg stored on prior event. */
export function findPathOwnerEventId(eventId: string, events: ProgramEvent[]): string | null {
  return outgoingPathOwnerId(eventId, events) ?? incomingPathOwnerId(eventId, events)
}

export function updateSegmentHandle(
  segments: CubicSegment[],
  segIdx: number,
  which: 'p1' | 'p2',
  point: Point,
): CubicSegment[] {
  if (segIdx < 0 || segIdx >= segments.length) return segments
  const next = segments.map((s) => ({ ...s, p1: { ...s.p1 }, p2: { ...s.p2 } }))
  // Handles aren't physical positions — unlike p0/p3, no reason to clamp them to the rink.
  next[segIdx][which] = point
  return next
}

export function updateSegmentControl(
  segments: CubicSegment[],
  segIdx: number,
  which: 'p0' | 'p1' | 'p2' | 'p3',
  point: Point,
  anchors: SnapAnchor[],
  _owner?: ProgramEvent,
  _events?: ProgramEvent[],
): CubicSegment[] {
  if (which === 'p1' || which === 'p2') {
    return updateSegmentHandle(segments, segIdx, which, point)
  }
  if (segIdx < 0 || segIdx >= segments.length) return segments
  const next = cloneSegments(segments)
  const clamped = clampToRink(point)

  if (which === 'p3') {
    const { point: p3 } = snapToAnchorsWithOwners(clamped, anchors)
    shiftBezierEndpoint(next[segIdx], 'p3', p3)
    if (segIdx + 1 < next.length) {
      next[segIdx + 1].p0 = next[segIdx].p3
    }
    return next
  }

  if (which === 'p0' && segIdx === 0) {
    const { point: p0 } = snapToAnchorsWithOwners(clamped, anchors)
    shiftBezierEndpoint(next[0], 'p0', p0)
    return next
  }

  return segments
}

export function segmentsToSvgD(segments: CubicSegment[], width: number, height: number): string | null {
  if (!segments.length) return null
  const parts: string[] = []
  for (const seg of segments) {
    const p0 = toSvg(seg.p0.x, seg.p0.y, width, height)
    const p1 = toSvg(seg.p1.x, seg.p1.y, width, height)
    const p2 = toSvg(seg.p2.x, seg.p2.y, width, height)
    const p3 = toSvg(seg.p3.x, seg.p3.y, width, height)
    if (!parts.length) parts.push(`M ${p0.sx} ${p0.sy}`)
    parts.push(`C ${p1.sx} ${p1.sy} ${p2.sx} ${p2.sy} ${p3.sx} ${p3.sy}`)
  }
  return parts.join(' ')
}
