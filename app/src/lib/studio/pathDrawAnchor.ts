/** Rink anchor labels for path draw mode. */

import { eventLabel } from './pathDraw'
import type { ProgramEvent } from '../types'

export function pathDrawAnchorPos(event: ProgramEvent | undefined): { x: number; y: number } | null {
  if (!event) return null
  return event.exit?.pos ?? event.entry?.pos ?? null
}

export function pathDrawStartLabel(events: ProgramEvent[], startEventId: string): string {
  const ev = events.find((e) => e.id === startEventId)
  return ev ? eventLabel(ev) : startEventId
}

export function pathDrawAnchorLabel(events: ProgramEvent[], anchorEventId: string): string {
  const ev = events.find((e) => e.id === anchorEventId)
  return ev ? eventLabel(ev) : anchorEventId
}
