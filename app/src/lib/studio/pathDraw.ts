/** Rink path drawing — cubic Bézier segments + anchor snap. */

import { clampToRink, translateEventAnchors } from './placement'
import { isCompiledStepSequence } from '../engine/stepSequence'
import { isCompiledChoreoSequence } from '../engine/choreoSequence'
import { toSvg } from '../rink/coords'
import type { CubicSegment, Point, ProgramEvent } from '../types'

export const SNAP_THRESHOLD_M = 1.4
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

export function collectSnapAnchors(events: ProgramEvent[], excludeId?: string): Point[] {
  return collectSnapAnchorsWithOwners(events, excludeId).map((a) => a.point)
}

export function collectSnapAnchorsWithOwners(
  events: ProgramEvent[],
  excludeId?: string,
): SnapAnchor[] {
  const anchors: SnapAnchor[] = []
  for (const e of events) {
    if (e.id === excludeId) continue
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
    if (d <= SNAP_THRESHOLD_M && (!best || d < best.d)) best = { d, anchor }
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
  thresholdM = SNAP_THRESHOLD_M,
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
  return findEventAtAnchorPos(lastPos, events, undefined, SNAP_THRESHOLD_M * 1.05)?.id ?? startEventId
}

export interface PathDrawAppendInput {
  eventId: string
  draftSegments: CubicSegment[]
}

export interface PathDrawAppendResult {
  ownerEventId: string
  draftSegments: CubicSegment[]
}

/** Append a path point; flips to earlier event when drawing backward along the timeline. */
export function appendPathDrawPoint(
  session: PathDrawAppendInput,
  drawEvent: ProgramEvent,
  snappedPoint: Point,
  anchor: SnapAnchor | undefined,
  events: ProgramEvent[],
): PathDrawAppendResult {
  const anchorId = anchor?.eventId
  const drawId = session.eventId

  if (anchorId && anchorId !== drawId && isEarlier(anchorId, drawId, events)) {
    const earlier = events.find((e) => e.id === anchorId)!
    const later = drawEvent
    const startRef = earlier.exit?.pos ?? earlier.entry?.pos
    const endPoint = clampToRink(later.entry?.pos ?? later.exit?.pos ?? snappedPoint)
    const base = [...(earlier.pathCurve?.segments ?? [])]
    const draftSegments = appendBezierSegment(base, startRef, endPoint, {
      startFacing: earlier.exit?.facing ?? earlier.entry?.facing,
      endFacing: later.entry?.facing ?? later.exit?.facing,
    })
    return { ownerEventId: anchorId, draftSegments }
  }

  const ownerId = pathOwnerForLink(drawId, anchorId, events)
  const ownerEvent = events.find((e) => e.id === ownerId) ?? drawEvent
  let baseSegments = session.draftSegments
  if (ownerId !== drawId) {
    baseSegments = [...(ownerEvent.pathCurve?.segments ?? [])]
  }

  const startRef = ownerEvent.exit?.pos ?? ownerEvent.entry?.pos
  const startFacing = ownerEvent.exit?.facing ?? ownerEvent.entry?.facing
  const endFacing = facingAtAnchor(events, anchor)
  const draftSegments = appendBezierSegment(baseSegments, startRef, snappedPoint, {
    startFacing,
    endFacing,
  })
  return { ownerEventId: ownerId, draftSegments }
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

function outboundTangent(seg: CubicSegment): Point {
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

  return {
    p1: clampToRink({ x: p0.x + t0.x * len, y: p0.y + t0.y * len }),
    p2: clampToRink({ x: p3.x - t1.x * len, y: p3.y - t1.y * len }),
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

/** Endpoints (p3, and p0 on first segment) take priority over bend handles. */
export function hitTestPathControl(
  segments: CubicSegment[],
  pos: Point,
  thresholdM = HANDLE_HIT_M,
): { segIdx: number; which: 'p0' | 'p1' | 'p2' | 'p3' } | null {
  for (let i = segments.length - 1; i >= 0; i--) {
    const p3 = segments[i].p3
    if (Math.hypot(pos.x - p3.x, pos.y - p3.y) <= thresholdM) {
      return { segIdx: i, which: 'p3' }
    }
  }
  const bend = hitTestPathHandle(segments, pos, thresholdM)
  if (bend) return bend
  if (segments.length > 0) {
    const p0 = segments[0].p0
    if (Math.hypot(pos.x - p0.x, pos.y - p0.y) <= thresholdM) {
      return { segIdx: 0, which: 'p0' }
    }
  }
  return null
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

  for (let i = 0; i < segs.length; i++) {
    const { point: p3 } = snapToAnchorsWithOwners(segs[i].p3, anchors)
    shiftBezierEndpoint(segs[i], 'p3', p3)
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
      Math.hypot(segs[0].p0.x - startPos.x, segs[0].p0.y - startPos.y) <= SNAP_THRESHOLD_M * 1.05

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
      if (snap0.snapped) {
        links.push({
          ownerEventId: owner.id,
          segIdx: 0,
          end: 'p0',
          anchorEventId: snap0.snapped.eventId,
          anchorRole: snap0.snapped.role,
        })
      }
    }

    for (let i = 0; i < segs.length; i++) {
      const snap3 = snapToAnchorsWithOwners(segs[i].p3, anchors)
      if (snap3.snapped) {
        links.push({
          ownerEventId: owner.id,
          segIdx: i,
          end: 'p3',
          anchorEventId: snap3.snapped.eventId,
          anchorRole: snap3.snapped.role,
        })
      }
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
    seg.p2 = clampToRink({ x: seg.p2.x + dx, y: seg.p2.y + dy })
    return
  }
  const dx = target.x - seg.p0.x
  const dy = target.y - seg.p0.y
  seg.p0 = target
  seg.p1 = clampToRink({ x: seg.p1.x + dx, y: seg.p1.y + dy })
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

  for (let i = 0; i < segs.length; i++) {
    const { point: p3, snapped } = snapToAnchorsWithOwners(segs[i].p3, anchors)
    segs[i].p3 = p3
    const prev = i > 0 ? segs[i - 1] : undefined
    const { p1, p2 } = tangentHandles(segs[i].p0, p3, {
      startFacing: i === 0 ? (owner.exit?.facing ?? owner.entry?.facing) : undefined,
      endFacing: snapped ? facingAtAnchor(events, snapped) : undefined,
      prevSegment: prev,
    })
    segs[i].p1 = p1
    segs[i].p2 = p2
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

/** Event that stores pathCurve for a chain touching eventId (storage owner, not leg start). */
export function findPathOwnerEventId(eventId: string, events: ProgramEvent[]): string | null {
  const self = events.find((e) => e.id === eventId)
  if (self?.pathCurve?.segments?.length) return eventId

  for (const e of events) {
    const segs = e.pathCurve?.segments
    if (!segs?.length) continue
    const startHit = findEventAtAnchorPos(segs[0].p0, events, e.id, SNAP_THRESHOLD_M * 1.5)
    if (startHit?.id === eventId) return e.id
    for (const seg of segs) {
      const endHit = findEventAtAnchorPos(seg.p3, events, e.id, SNAP_THRESHOLD_M * 1.5)
      if (endHit?.id === eventId) return e.id
    }
  }
  return null
}

export function updateSegmentHandle(
  segments: CubicSegment[],
  segIdx: number,
  which: 'p1' | 'p2',
  point: Point,
): CubicSegment[] {
  if (segIdx < 0 || segIdx >= segments.length) return segments
  const next = segments.map((s) => ({ ...s, p1: { ...s.p1 }, p2: { ...s.p2 } }))
  next[segIdx][which] = clampToRink(point)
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
