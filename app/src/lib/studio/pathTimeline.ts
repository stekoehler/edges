/** Timeline clips for drawn rink paths (connectors between events). */

import { pathCurveLengthM, pathMetrics, type PathMetrics } from './pathMetrics'
import { eventsByTime, findEventAtAnchorPos, SNAP_THRESHOLD_M } from './pathDraw'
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
  if (fromIdx < 0 || toIdx < 0 || toIdx <= fromIdx || !legSegments.length) return
  const from = ordered[fromIdx]
  const to = ordered[toIdx]
  const metrics = pathMetrics(pathCurveLengthM(legSegments), speedMps)
  const glideSec = metrics?.durationSec ?? 0
  if (glideSec <= 0) return

  const start = eventEndSec(from)
  const gapEnd = to.time.startSec
  const maxDur = gapEnd - start
  if (maxDur <= 0) return
  const dur = Math.min(glideSec, maxDur)

  const label = metrics
    ? `${metrics.lengthM.toFixed(0)} m · ~${metrics.durationSec.toFixed(1)} s`
    : 'path'
  clips.push({
    id: `path:${fromId}->${toId}`,
    start,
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

    let fromId = e.id
    let legSegs: CubicSegment[] = []

    for (const seg of segments) {
      legSegs.push(seg)
      const hit = findEventAtAnchorPos(seg.p3, events, fromId, SNAP_THRESHOLD_M * 1.25)
      if (!hit) continue
      pushLegClip(clips, ordered, e.id, fromId, hit.id, legSegs, speedMps)
      fromId = hit.id
      legSegs = []
    }
  }
  return clips
}
