/** Timeline refit when a saved path needs more glide time than the current gap. */

import { eventEndSec } from './chapters'
import { pathCurveLengthM, pathMetrics } from './pathMetrics'
import { extractLegSegments } from './skaterTrajectory'
import { MIN_ELEMENT_GAP_SEC } from './pathTimeConflict'
import type { ProgramEvent } from '../types'

export interface GlideRefitPlan {
  targetEventId: string
  requiredStartSec: number
  glideSec: number
}

/** Compute a later start time for the path target when glide exceeds the gap. */
export function planGlideRefitForSavedLeg(
  events: ProgramEvent[],
  pathOwnerEventId: string,
  fromId: string,
  toId: string,
  speedMps: number,
): GlideRefitPlan | null {
  const from = events.find((e) => e.id === fromId)
  const to = events.find((e) => e.id === toId)
  const owner = events.find((e) => e.id === pathOwnerEventId)
  if (!from || !to || !owner?.pathCurve?.segments?.length) return null

  const leg = extractLegSegments(owner.pathCurve.segments, fromId, toId, events)
  if (!leg.length) return null

  const glideSec = pathMetrics(pathCurveLengthM(leg), speedMps)?.durationSec ?? 0
  if (glideSec <= 0) return null

  const fromEnd = eventEndSec(from)
  const requiredStart = fromEnd + Math.max(MIN_ELEMENT_GAP_SEC, glideSec)
  if (to.time.startSec + 0.05 >= requiredStart) return null

  return {
    targetEventId: toId,
    requiredStartSec: Math.round(requiredStart * 10) / 10,
    glideSec,
  }
}

export function eventLabelForRefit(events: ProgramEvent[], eventId: string): string {
  const ev = events.find((e) => e.id === eventId)
  return ev?.element?.code ?? ev?.label ?? eventId
}
