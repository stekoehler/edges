import type { BeatMapEntry } from './types'

const DEFAULT_BEATS_PER_BAR = 4

export function beatOffsetSec(map: BeatMapEntry[] | undefined): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length) return 0
  const raw = norm[0].beatOffsetSec
  if (raw == null || !Number.isFinite(raw) || raw < 0) return 0
  return raw
}

export function normalizeBeatMap(map: BeatMapEntry[] | undefined): BeatMapEntry[] {
  if (!map?.length) return []
  const sorted = [...map]
    .map((e) => ({
      atSec: Math.max(0, e.atSec),
      bpm: e.bpm,
      beatsPerBar: e.beatsPerBar ?? DEFAULT_BEATS_PER_BAR,
      beatOffsetSec: e.beatOffsetSec,
    }))
    .filter((e) => e.bpm > 0)
    .sort((a, b) => a.atSec - b.atSec)
  if (!sorted.length) return []
  const offset = sorted[0].beatOffsetSec
  return sorted.map((e, i) => ({
    atSec: e.atSec,
    bpm: e.bpm,
    beatsPerBar: e.beatsPerBar,
    ...(i === 0 && offset != null && Number.isFinite(offset) && offset >= 0
      ? { beatOffsetSec: offset }
      : {}),
  }))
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
  const offset = beatOffsetSec(norm)
  if (offset > durationSec + 0.01) {
    errors.push(`beatOffsetSec ${offset}s exceeds duration`)
  }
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
  const offset = beatOffsetSec(norm)
  let beats = 0
  let t = fromSec
  if (t < offset) t = offset
  if (t >= toSec) return 0

  while (t < toSec - 1e-9) {
    const idx = segmentIndex(norm, t)
    const seg = norm[idx]
    const countStart = idx === 0 ? Math.max(seg.atSec, offset) : seg.atSec
    if (t < countStart) t = countStart
    if (t >= toSec) break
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
  if (!norm.length) return 0
  const offset = beatOffsetSec(norm)
  if (beat <= 0) return offset

  let remaining = beat
  for (let i = 0; i < norm.length; i++) {
    const seg = norm[i]
    const segEnd = i + 1 < norm.length ? norm[i + 1].atSec : Number.POSITIVE_INFINITY
    const secPerBeat = 60 / seg.bpm
    const countStart = i === 0 ? Math.max(seg.atSec, offset) : seg.atSec
    const segDur = segEnd === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : segEnd - countStart
    const beatsInSeg =
      segDur === Number.POSITIVE_INFINITY ? Number.POSITIVE_INFINITY : segDur / secPerBeat
    if (remaining <= beatsInSeg + 1e-9) return countStart + remaining * secPerBeat
    remaining -= beatsInSeg
  }
  const last = norm[norm.length - 1]
  const lastStart = norm.length === 1 ? Math.max(last.atSec, offset) : last.atSec
  return lastStart + remaining * (60 / last.bpm)
}

/** Nearest beat second for snap-to-beat. */
export function snapSecToBeat(sec: number, map: BeatMapEntry[] | undefined): number {
  const norm = normalizeBeatMap(map)
  if (!norm.length) return sec
  const beat = beatAtSec(sec, norm)
  const rounded = Math.round(beat)
  return Math.max(0, secAtBeat(rounded, norm))
}

const FALLBACK_NUDGE_SEC = 0.5

/** Move playhead by whole beats; without beatMap uses 0.5s per beat (120 BPM). */
export function nudgeSecByBeats(
  sec: number,
  deltaBeats: number,
  map: BeatMapEntry[] | undefined,
  durationSec: number,
): number {
  const norm = normalizeBeatMap(map)
  let next: number
  if (!norm.length) {
    next = sec + deltaBeats * FALLBACK_NUDGE_SEC
  } else {
    const beat = beatAtSec(sec, norm)
    next = secAtBeat(beat + deltaBeats, norm)
  }
  return Math.max(0, Math.min(durationSec, Math.round(next * 10) / 10))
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
