/** Rink anchor labels for path draw mode. */

import {
  eventLabel,
  movementLaneEvents,
  movementTimePredecessor,
  successorEventId,
} from './pathDraw'
import type { ProgramEvent } from '../types'

export function pathDrawAnchorPos(event: ProgramEvent | undefined): { x: number; y: number } | null {
  if (!event) return null
  return event.exit?.pos ?? event.entry?.pos ?? null
}

export function pathDrawTargetLabel(events: ProgramEvent[], targetEventId: string): string {
  const ev = events.find((e) => e.id === targetEventId)
  return ev ? eventLabel(ev) : targetEventId
}

/** @deprecated use pathDrawTargetLabel */
export const pathDrawStartLabel = pathDrawTargetLabel

export function pathDrawAnchorLabel(events: ProgramEvent[], anchorEventId: string): string {
  const ev = events.find((e) => e.id === anchorEventId)
  return ev ? eventLabel(ev) : anchorEventId
}

export interface PathDrawRoles {
  targetId: string
  anchorId: string | null
}

/** Target is always the timeline-newest element in the active leg; anchor is the other end. */
export function resolvePathDrawRoles(
  events: ProgramEvent[],
  armedEventId: string,
  lastSnapEventId: string,
): PathDrawRoles {
  const armed = events.find((e) => e.id === armedEventId)
  const snapped = events.find((e) => e.id === lastSnapEventId)

  if (armed && snapped && armed.id !== snapped.id) {
    const targetId = armed.time.startSec >= snapped.time.startSec ? armed.id : snapped.id
    const anchorId = targetId === armed.id ? snapped.id : armed.id
    return { targetId, anchorId }
  }

  const movement = movementLaneEvents(events)
  const tailId = movement.at(-1)?.id ?? armedEventId
  const targetId =
    armedEventId === tailId ? armedEventId : (successorEventId(armedEventId, events) ?? armedEventId)
  const pred = movementTimePredecessor(targetId, events)
  return { targetId, anchorId: pred?.id ?? null }
}
