import { eventEndSec } from './chapters'
import { eventsByTime } from './pathDraw'
import type { ProgramChapter, ProgramEvent } from '../types'

export const PLACEMENT_GAP_SEC = 0.3
export const TAIL_EPS_SEC = 0.05

export function programTailSec(events: ProgramEvent[]): number {
  if (!events.length) return 0
  return Math.max(...events.map(eventEndSec))
}

/** Last event on the timeline by end time (tie-break: later start). */
export function lastTimelineEvent(events: ProgramEvent[]): ProgramEvent | null {
  if (!events.length) return null
  return [...events].sort((a, b) => {
    const endDiff = eventEndSec(b) - eventEndSec(a)
    if (Math.abs(endDiff) > 1e-6) return endDiff
    return b.time.startSec - a.time.startSec
  })[0]
}

export function resolvePlacementStartSec(
  events: ProgramEvent[],
  playheadSec: number,
  elementDurationSec: number,
  options?: {
    chapter?: ProgramChapter | null
    musicDurationSec?: number
    explicitStartSec?: number
  },
): number {
  if (options?.explicitStartSec != null) {
    return clampPlacementStart(
      options.explicitStartSec,
      elementDurationSec,
      options.chapter,
      options.musicDurationSec,
    )
  }

  const tail = programTailSec(events)
  let start: number
  if (!events.length) {
    start = playheadSec
  } else if (playheadSec > tail + TAIL_EPS_SEC) {
    start = playheadSec
  } else {
    start = tail + PLACEMENT_GAP_SEC
  }

  return clampPlacementStart(start, elementDurationSec, options?.chapter, options?.musicDurationSec)
}

function clampPlacementStart(
  startSec: number,
  elementDurationSec: number,
  chapter?: ProgramChapter | null,
  musicDurationSec = Infinity,
): number {
  let t = Math.max(0, startSec)
  const latest = Math.max(0, musicDurationSec - elementDurationSec)
  t = Math.min(t, latest)

  if (chapter) {
    const minStart = chapter.startSec
    const maxStart = Math.max(minStart, chapter.endSec - elementDurationSec)
    t = Math.min(Math.max(t, minStart), maxStart)
  }

  return Math.round(t * 10) / 10
}

/** Event immediately before a proposed start time on the timeline. */
export function priorEventForInsert(
  events: ProgramEvent[],
  insertStartSec: number,
): ProgramEvent | null {
  const ordered = eventsByTime(events)
  let prior: ProgramEvent | null = null
  for (const e of ordered) {
    if (e.time.startSec < insertStartSec - 0.05) prior = e
    else break
  }
  return prior
}

/** Event label for “placed after …” when smart-append was used (not playhead override). */
export function placementAfterEventHint(
  events: ProgramEvent[],
  playheadSec: number,
  explicitStartSec?: number,
): ProgramEvent | null {
  if (!events.length || explicitStartSec != null) return null
  const tail = programTailSec(events)
  if (playheadSec > tail + TAIL_EPS_SEC) return null
  return lastTimelineEvent(events)
}

export function formatPlacementHint(
  startSec: number,
  afterEvent: ProgramEvent | null,
  code: string,
): string {
  const loc = `Placed at ${startSec.toFixed(1)}s`
  if (afterEvent) {
    const label = afterEvent.element?.code ?? afterEvent.label ?? 'element'
    return `${loc} (after ${label}) · ${code}`
  }
  return `${loc} · ${code}`
}
