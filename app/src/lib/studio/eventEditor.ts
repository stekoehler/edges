/** Clone / paste helpers for rink element editing. */

import { eventDurationSec } from './durationDefaults'
import { eventMarkerPos, translateEventGeometry } from './placement'
import type { Point, ProgramEvent } from '../types'

export function cloneEventAt(
  source: ProgramEvent,
  newId: string,
  anchorPos: Point,
  startSec: number,
): ProgramEvent {
  const cloned = structuredClone(source)
  cloned.id = newId
  cloned.time = { ...cloned.time, startSec: Math.max(0, startSec) }
  delete cloned.stepSequenceRef
  delete cloned.choreoSequenceRef
  return { ...cloned, ...translateEventGeometry(cloned, anchorPos) }
}

export function duplicateOffsetPos(source: ProgramEvent): Point {
  const anchor = eventMarkerPos(source) ?? { x: 0, y: 0 }
  return { x: anchor.x + 2, y: anchor.y + 0.8 }
}

export function duplicateStartSec(source: ProgramEvent): number {
  return source.time.startSec + eventDurationSec(source)
}

export function eventMenuTitle(event: ProgramEvent): string {
  return event.element?.code ?? event.label ?? event.kind
}
