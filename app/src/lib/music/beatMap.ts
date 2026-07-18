import type { BeatMapEntry } from './types'

const DEFAULT_BEATS_PER_BAR = 4

export function normalizeBeatMap(map: BeatMapEntry[] | undefined): BeatMapEntry[] {
  if (!map?.length) return []
  return [...map]
    .map((e) => ({
      atSec: Math.max(0, e.atSec),
      bpm: e.bpm,
      beatsPerBar: e.beatsPerBar ?? DEFAULT_BEATS_PER_BAR,
    }))
    .filter((e) => e.bpm > 0)
    .sort((a, b) => a.atSec - b.atSec)
}

export function defaultBeatMap(durationSec: number, bpm = 120): BeatMapEntry[] {
  if (durationSec <= 0) return []
  return [{ atSec: 0, bpm, beatsPerBar: DEFAULT_BEATS_PER_BAR }]
}

export function validateBeatMap(map: BeatMapEntry[] | undefined, durationSec: number): string[] {
  const errors: string[] = []
  const norm = normalizeBeatMap(map)
  if (!norm.length) return errors
  if (norm[0].atSec > 0.001) errors.push('beatMap must start at 0s')
  for (const e of norm) {
    if (e.atSec > durationSec + 0.01) errors.push(`beatMap segment at ${e.atSec}s exceeds duration`)
    if (e.bpm <= 0) errors.push(`beatMap bpm must be > 0 at ${e.atSec}s`)
  }
  return errors
}

function segmentIndex(map: BeatMapEntry[], sec: number): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length) return -1
  let idx = 0
  for (let i = 0; i < norm.length; i++) {
    if (norm[i].atSec <= sec + 1e-9) idx = i
    else break
  }
  return idx
}

function beatsBetween(map: BeatMapEntry[], fromSec: number, toSec: number): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length || toSec <= fromSec) return 0
  let beats = 0
  let t = fromSec
  while (t < toSec - 1e-9) {
    const idx = segmentIndex(norm, t)
    const seg = norm[idx]
    const nextBoundary =
      idx + 1 < norm.length ? norm[idx + 1].atSec : Number.POSITIVE_INFINITY
    const end = Math.min(toSec, nextBoundary)
    beats += ((end - t) * seg.bpm) / 60
    t = end
  }
  return beats
}

/** Musical beat index (0-based, fractional) at wall-clock second. */
export function beatAtSec(sec: number, map: BeatMapEntry[] | undefined): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length || sec <= 0) return 0
  return beatsBetween(norm, 0, sec)
}

/** Wall-clock second for a musical beat index (inverse of beatAtSec). */
export function secAtBeat(beat: number, map: BeatMapEntry[] | undefined): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length || beat <= 0) return 0
  let remaining = beat
  let t = 0
  for (let i = 0; i < norm.length; i++) {
    const seg = norm[i]
    const segEnd = i + 1 < norm.length ? norm[i + 1].atSec : Number.POSITIVE_INFINITY
    const secPerBeat = 60 / seg.bpm
    const segDur = segEnd === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : segEnd - t
    const beatsInSeg =
      segDur === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : segDur / secPerBeat
    if (remaining <= beatsInSeg + 1e-9) return t + remaining * secPerBeat
    remaining -= beatsInSeg
    t = segEnd
  }
  const last = norm[norm.length - 1]
  return t + remaining * (60 / last.bpm)
}

/** Nearest beat second for snap-to-beat. */
export function snapSecToBeat(sec: number, map: BeatMapEntry[] | undefined): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length) return sec
  const beat = beatAtSec(sec, norm)
  const rounded = Math.round(beat)
  return Math.max(0, secAtBeat(rounded, norm))
}

export type BeatRulerTick = { sec: number; kind: 'bar' | 'beat'; label?: string }

/** Ruler ticks for timeline — bar boundaries + beats between them. */
export function beatRulerTicks(
  map: BeatMapEntry[] | undefined,
  durationSec: number,
  maxTicks = 600,
): BeatRulerTick[] {
  const norm = normalizeBeatMap(map)
  if (!norm.length || durationSec <= 0) return []
  const ticks: BeatRulerTick[] = []
  let beat = 0
  while (ticks.length < maxTicks) {
    const sec = secAtBeat(beat, norm)
    if (sec > durationSec + 1e-6) break
    const seg = norm[segmentIndex(norm, sec)]
    const bpb = seg.beatsPerBar ?? DEFAULT_BEATS_PER_BAR
    const isBar = beat % bpb === 0
    ticks.push({
      sec,
      kind: isBar ? 'bar' : 'beat',
      label: isBar ? `${Math.floor(beat / bpb) + 1}` : undefined,
    })
    beat += 1
    if (beat > durationSec * 4) break
  }
  return ticks
}
