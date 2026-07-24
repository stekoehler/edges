/** Live playback position on ice from element anchors + drawn glide paths. */

import { eventsByTime, findEventAtAnchorPos, SNAP_THRESHOLD_M } from './pathDraw'
import { isCompiledChoreoSequence } from '../engine/choreoSequence'
import { isCompiledStepSequence } from '../engine/stepSequence'
import { cubicBezierLengthM, cubicPoint, DEFAULT_GLIDE_SPEED_MPS, pathCurveLengthM } from './pathMetrics'
import { pathConnectorClips, type PathTimelineClip } from './pathTimeline'
import { eventDurationSec } from './durationDefaults'
import { eventMarkerPos } from './placement'
import type { CubicSegment, Point, ProgramEvent } from '../types'

export const PLAYBACK_DIM_OPACITY = 0.3

function elementDurationSec(event: ProgramEvent): number {
  return eventDurationSec(event)
}

export function eventEndSec(event: ProgramEvent): number {
  return event.time.startSec + elementDurationSec(event)
}

/** StSq/ChSq protocol shells — linked turns/moves are the spatial truth during playback. */
export function isPlaybackShell(event: ProgramEvent, events: ProgramEvent[]): boolean {
  return isCompiledStepSequence(event, events) || isCompiledChoreoSequence(event, events)
}

export function eventsForPlayback(events: ProgramEvent[]): ProgramEvent[] {
  return eventsByTime(events).filter((e) => !isPlaybackShell(e, events))
}

export function extractLegSegments(
  segments: CubicSegment[],
  fromId: string,
  toId: string,
  events: ProgramEvent[],
): CubicSegment[] {
  const leg: CubicSegment[] = []
  let active = false
  for (const seg of segments) {
    if (!active) {
      const atStart = findEventAtAnchorPos(seg.p0, events, undefined, SNAP_THRESHOLD_M * 2)
      if (atStart?.id === fromId) active = true
      else if (fromId === toId && leg.length === 0) active = true
    }
    if (!active) continue
    leg.push(seg)
    const atEnd = findEventAtAnchorPos(seg.p3, events, undefined, SNAP_THRESHOLD_M * 2)
    if (atEnd?.id === toId) break
  }
  return leg
}

type HoldSegment = { kind: 'hold'; startSec: number; endSec: number; pos: Point }
type GlideSegment = {
  kind: 'glide'
  startSec: number
  endSec: number
  from: Point
  to: Point
  curve?: CubicSegment[]
}
type PlaybackSegment = HoldSegment | GlideSegment

function lerpPoint(a: Point, b: Point, u: number): Point {
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }
}

function pointAlongCurveChain(segments: CubicSegment[], u: number): Point {
  if (!segments.length) return { x: 0, y: 0 }
  const lengths = segments.map((s) => cubicBezierLengthM(s))
  const total = lengths.reduce((a, b) => a + b, 0)
  if (total <= 0) return cubicPoint(segments[0], 0)

  let target = Math.max(0, Math.min(1, u)) * total
  for (let i = 0; i < segments.length; i++) {
    if (target <= lengths[i] || i === segments.length - 1) {
      const localU = lengths[i] > 0 ? target / lengths[i] : 0
      return cubicPoint(segments[i], Math.min(1, Math.max(0, localU)))
    }
    target -= lengths[i]
  }
  return cubicPoint(segments[segments.length - 1], 1)
}

function resolveGlideCurve(
  events: ProgramEvent[],
  clips: PathTimelineClip[],
  fromId: string,
  toId: string,
): CubicSegment[] | undefined {
  const clip = clips.find((c) => c.ownerEventId === fromId && c.targetEventId === toId)
  if (clip) {
    const owner = events.find((e) => e.id === clip.pathOwnerEventId)
    const leg = owner?.pathCurve?.segments
      ? extractLegSegments(owner.pathCurve.segments, clip.ownerEventId, clip.targetEventId, events)
      : []
    if (leg.length) return leg
  }
  // Multi-hop path: Mo→2S may have no direct clip when intermediate anchors sit on the curve.
  for (const e of events) {
    const segments = e.pathCurve?.segments
    if (!segments?.length) continue
    const leg = extractLegSegments(segments, fromId, toId, events)
    if (leg.length) return leg
  }
  return undefined
}

function positionOnSegment(seg: PlaybackSegment, t: number): Point {
  const span = seg.endSec - seg.startSec
  const u = span > 0 ? (t - seg.startSec) / span : 0
  if (seg.kind === 'hold') return seg.pos
  if (seg.curve?.length) return pointAlongCurveChain(seg.curve, u)
  return lerpPoint(seg.from, seg.to, u)
}

export function buildPlaybackSegments(
  events: ProgramEvent[],
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): PlaybackSegment[] {
  const ordered = eventsForPlayback(events)
  if (!ordered.length) return []

  const clips = pathConnectorClips(events, speedMps)
  const segments: PlaybackSegment[] = []
  let lastPos: Point | null = null

  for (let i = 0; i < ordered.length; i++) {
    const event = ordered[i]
    const pos = eventMarkerPos(event)
    const start = event.time.startSec
    const end = eventEndSec(event)

    if (i > 0) {
      const prev = ordered[i - 1]
      const gapStart = eventEndSec(prev)
      const gapEnd = start
      if (gapEnd > gapStart + 1e-6) {
        const from = lastPos ?? eventMarkerPos(prev)
        const to = pos
        if (from && to) {
          const curve = resolveGlideCurve(events, clips, prev.id, event.id)
          segments.push({
            kind: 'glide',
            startSec: gapStart,
            endSec: gapEnd,
            from,
            to,
            curve,
          })
          lastPos = to
        }
      }
    }

    if (pos) {
      if (end > start + 1e-6) {
        segments.push({ kind: 'hold', startSec: start, endSec: end, pos })
      }
      lastPos = pos
    } else if (lastPos && end > start + 1e-6) {
      segments.push({ kind: 'hold', startSec: start, endSec: end, pos: lastPos })
    }
  }

  return segments
}

export function skaterPositionAtSec(
  events: ProgramEvent[],
  t: number,
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): Point | null {
  const segments = buildPlaybackSegments(events, speedMps)
  if (!segments.length) return null

  if (t < segments[0].startSec) {
    return segments[0].kind === 'hold' ? segments[0].pos : segments[0].from
  }

  let active: PlaybackSegment | null = null
  for (const seg of segments) {
    if (t >= seg.startSec && t <= seg.endSec) active = seg
  }
  if (active) return positionOnSegment(active, t)

  const last = segments[segments.length - 1]
  return last.kind === 'hold' ? last.pos : last.to
}

/** Map layer is fully past the playhead — reveal at full opacity during playback. */
export function playbackRevealOpacity(
  revealEndSec: number,
  playheadSec: number,
  playing: boolean,
  dimOpacity = PLAYBACK_DIM_OPACITY,
): number {
  if (!playing) return 1
  return playheadSec >= revealEndSec ? 1 : dimOpacity
}

/** @deprecated use playbackRevealOpacity */
export const playbackClipOpacity = playbackRevealOpacity

export interface PathRevealProgress {
  /** 0–1 arc-length revealed along the stored pathCurve. */
  revealedFraction: number
  complete: boolean
}

/** Glide window on the program clock — full gap between elements, not path-clip duration. */
export function glideWindowSec(
  clip: PathTimelineClip,
  events: ProgramEvent[],
): { startSec: number; endSec: number } {
  const target = events.find((e) => e.id === clip.targetEventId)
  const endSec = target?.time.startSec ?? clip.start + clip.dur
  return { startSec: clip.start, endSec: Math.max(clip.start, endSec) }
}

/** Progressive path reveal — arc length tracks skater progress across the full inter-element gap. */
export function pathMapRevealProgress(
  pathOwner: ProgramEvent,
  events: ProgramEvent[],
  playheadSec: number,
  playing: boolean,
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): PathRevealProgress {
  const segments = pathOwner.pathCurve?.segments
  if (!playing || !segments?.length) {
    return { revealedFraction: 1, complete: true }
  }

  const clips = pathConnectorClips(events, speedMps)
    .filter((c) => c.pathOwnerEventId === pathOwner.id)
    .sort((a, b) => a.start - b.start)

  if (!clips.length) {
    return { revealedFraction: 0, complete: false }
  }

  const totalLen = pathCurveLengthM(segments)
  if (totalLen <= 0) return { revealedFraction: 1, complete: true }

  let revealedLen = 0
  let complete = true

  for (const clip of clips) {
    const leg = extractLegSegments(segments, clip.ownerEventId, clip.targetEventId, events)
    const legLen = pathCurveLengthM(leg)
    const { startSec, endSec } = glideWindowSec(clip, events)
    const gapSpan = endSec - startSec

    if (playheadSec >= endSec) {
      revealedLen += legLen
      continue
    }

    complete = false
    if (playheadSec > startSec && gapSpan > 0) {
      const u = Math.max(0, Math.min(1, (playheadSec - startSec) / gapSpan))
      revealedLen += legLen * u
    } else if (playheadSec <= startSec) {
      // Playhead has not reached this leg yet — earlier legs are done; stop here.
      break
    }
    break
  }

  return {
    revealedFraction: Math.min(1, revealedLen / totalLen),
    complete,
  }
}

/** @deprecated use pathMapRevealProgress */
export function pathMapRevealOpacity(
  pathOwnerId: string,
  events: ProgramEvent[],
  playheadSec: number,
  playing: boolean,
  speedMps = DEFAULT_GLIDE_SPEED_MPS,
): number {
  const owner = events.find((e) => e.id === pathOwnerId)
  if (!owner) return 1
  const { revealedFraction, complete } = pathMapRevealProgress(
    owner,
    events,
    playheadSec,
    playing,
    speedMps,
  )
  if (!playing) return 1
  return complete ? 1 : PLAYBACK_DIM_OPACITY + (1 - PLAYBACK_DIM_OPACITY) * revealedFraction
}
