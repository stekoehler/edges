/** DAW-style ripple edit — shift subsequent timeline events when one moves. */

import { snapSecToBeat } from '../music/beatMap'
import { eventDurationSec } from './durationDefaults'
import type { BeatMapEntry, ProgramEvent } from '../types'

export interface RippleTimelineOptions {
  snapToBeat?: boolean
  beatMap?: BeatMapEntry[]
  musicDurationSec: number
}

/** Apply delta from a moved event to all events at/after its original start. */
export function planRippleTimelineMove(
  events: ProgramEvent[],
  movedId: string,
  newStartSec: number,
  options: RippleTimelineOptions,
): ProgramEvent[] | null {
  const moved = events.find((e) => e.id === movedId)
  if (!moved) return null

  const oldStart = moved.time.startSec
  const delta = Math.round((newStartSec - oldStart) * 10) / 10
  if (Math.abs(delta) < 0.05) return null

  const { musicDurationSec, snapToBeat, beatMap } = options

  const next = events.map((e) => {
    if (e.id === movedId) {
      return { ...e, time: { ...e.time, startSec: newStartSec } }
    }
    if (e.time.startSec + 0.05 < oldStart) return e

    const dur = eventDurationSec(e)
    const latestStart = Math.max(0, musicDurationSec - dur)
    let t = Math.round((e.time.startSec + delta) * 10) / 10
    t = Math.max(0, Math.min(latestStart, t))
    if (snapToBeat && beatMap?.length) {
      t = Math.round(snapSecToBeat(t, beatMap) * 10) / 10
      t = Math.max(0, Math.min(latestStart, t))
    }
    return { ...e, time: { ...e.time, startSec: t } }
  })

  return [...next].sort((a, b) => a.time.startSec - b.time.startSec)
}
