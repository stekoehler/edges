import type { BeatMapEntry } from './types'

const DEFAULT_BEATS_PER_BAR = 4

export type TempoReading = { startSec: number; bpm: number }

/** Merge windowed BPM readings into piecewise-constant beatMap segments. */
export function fitTempoSegments(
  readings: TempoReading[],
  fallbackBpm: number,
  mergeTolerance = 0.04,
): BeatMapEntry[] {
  const fallback = clampBpm(fallbackBpm)
  if (!readings.length) {
    return [{ atSec: 0, bpm: fallback, beatsPerBar: DEFAULT_BEATS_PER_BAR }]
  }

  const sorted = [...readings]
    .map((r) => ({ startSec: Math.max(0, r.startSec), bpm: clampBpm(r.bpm) }))
    .sort((a, b) => a.startSec - b.startSec)

  type Group = { atSec: number; bpm: number }
  const groups: Group[] = [{ atSec: 0, bpm: sorted[0].bpm }]
  let groupBpm = sorted[0].bpm
  let groupCount = 1

  for (let i = 1; i < sorted.length; i++) {
    const reading = sorted[i]
    const relDiff = Math.abs(reading.bpm - groupBpm) / groupBpm
    if (relDiff <= mergeTolerance) {
      groupCount += 1
      groupBpm = (groupBpm * (groupCount - 1) + reading.bpm) / groupCount
      groups[groups.length - 1].bpm = groupBpm
      continue
    }
    groups.push({ atSec: reading.startSec, bpm: reading.bpm })
    groupBpm = reading.bpm
    groupCount = 1
  }

  if (groups.length === 1) {
    return [
      {
        atSec: 0,
        bpm: Math.round(groups[0].bpm * 10) / 10,
        beatsPerBar: DEFAULT_BEATS_PER_BAR,
      },
    ]
  }

  return groups.map((g) => ({
    atSec: g.atSec,
    bpm: Math.round(g.bpm * 10) / 10,
    beatsPerBar: DEFAULT_BEATS_PER_BAR,
  }))
}

function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return 120
  return Math.min(200, Math.max(60, bpm))
}
