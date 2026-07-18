/** Timeline clips for drawn rink paths (connectors between events). */

import { pathCurveLengthM, pathMetrics, type PathMetrics } from './pathMetrics'
import {
  eventsByTime,
  resolvePathLegSource,
  resolvePathLegTarget,
  segmentEndsAtElement,
} from './pathDraw'
import type { CubicSegment, ProgramEvent } from '../types'

function eventEndSec(event: ProgramEvent): number {
  const dur = event.time.durationSec ?? (event.kind === 'element' ? 1.6 : 2)
  return event.time.startSec + dur
}

export interface PathTimelineClip {
  id: string
  start: number
  dur: number
  label: string
  /** Event the leg starts from (timeline placement). */
  ownerEventId: string
  /** Event where pathCurve segments are stored. */
  pathOwnerEventId: string
  targetEventId: string
  metrics: PathMetrics | null
}

function pushLegClip(
  clips: PathTimelineClip[],
  ordered: ProgramEvent[],
  pathOwnerEventId: string,
  fromId: string,
  toId: string,
  legSegments: CubicSegment[],
  speedMps: number,
) {
  const fromIdx = ordered.findIndex((e) => e.id === fromId)
  const toIdx = ordered.findIndex((e) => e.id === toId)
  if (fromIdx < 0 || toIdx < 0 || !legSegments.length) return
  // Spatial leg may end at a same-time or slightly overlapping turn (dense step sequences).
  if (toIdx < fromIdx) return

  const from = ordered[fromIdx]
  const to = ordered[toIdx]
  const metrics = pathMetrics(pathCurveLengthM(legSegments), speedMps)
  const glideSec = metrics?.durationSec ?? 0
  if (glideSec <= 0) return

  const fromEnd = eventEndSec(from)
  const toStart = to.time.startSec
  const gapDur = toStart - fromEnd

  let clipStart: number
  let dur: number
  if (gapDur > 1e-6) {
    clipStart = fromEnd
    dur = Math.min(glideSec, gapDur)
  } else {
    // Back-to-back / overlapping turns — still show the drawn path using physics duration.
    dur = glideSec
    clipStart = Math.max(0, toStart - dur)
  }

  const label = metrics
    ? `${metrics.lengthM.toFixed(0)} m · ~${metrics.durationSec.toFixed(1)} s`
    : 'path'
  clips.push({
    id: `path:${fromId}->${toId}`,
    start: clipStart,
    dur,
    label,
    ownerEventId: fromId,
    pathOwnerEventId,
    targetEventId: toId,
    metrics,
  })
}

/** One clip per snapped leg along a saved pathCurve (handles multi-hop via theatrical, etc.). */
export function pathConnectorClips(
  events: ProgramEvent[],
  speedMps: number,
): PathTimelineClip[] {
  const clips: PathTimelineClip[] = []
  const ordered = eventsByTime(events)

  for (const e of events) {
    const segments = e.pathCurve?.segments
    if (!segments?.length) continue

    let fromId = resolvePathLegSource(e.id, segments, events)
    let legSegs: CubicSegment[] = []

    for (const seg of segments) {
      legSegs.push(seg)
      const hit = segmentEndsAtElement(seg, fromId, events)
      if (!hit) continue
      pushLegClip(clips, ordered, e.id, fromId, hit.id, legSegs, speedMps)
      fromId = hit.id
      legSegs = []
    }
    if (legSegs.length) {
      const hit = resolvePathLegTarget(fromId, legSegs, events, { allowSuccessorFallback: true })
      if (hit && hit.id !== fromId) {
        pushLegClip(clips, ordered, e.id, fromId, hit.id, legSegs, speedMps)
      }
    }
  }
  return clips
}
