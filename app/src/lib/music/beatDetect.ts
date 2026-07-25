import { fitTempoSegments, type TempoReading } from './beatMapFit'
import type { BeatMapEntry } from './types'

const DEFAULT_BEATS_PER_BAR = 4
const TEMPO_RANGE = { minTempo: 60, maxTempo: 200 } as const
const WINDOW_SEC = 20
const WINDOW_STEP_SEC = 15
const MIN_WINDOW_SEC = 4

type BeatDetectorModule = {
  analyze: (
    buffer: AudioBuffer,
    offset?: number,
    duration?: number,
    tempoSettings?: { minTempo?: number; maxTempo?: number },
  ) => Promise<number>
  guess: (
    buffer: AudioBuffer,
    offset?: number,
    duration?: number,
    tempoSettings?: { minTempo?: number; maxTempo?: number },
  ) => Promise<{ bpm: number; offset: number }>
}

/** Assist-only beat suggestion from audio bytes — library when available, legacy fallback. */
export async function suggestBeatMap(
  audioBytes: ArrayBuffer | Uint8Array,
  durationSec: number,
  _mime = 'audio/mpeg',
): Promise<BeatMapEntry[]> {
  if (typeof AudioContext === 'undefined') {
    return legacyBeatMap(120)
  }

  const bytes = audioBytes instanceof Uint8Array ? audioBytes : new Uint8Array(audioBytes)
  const copy = new Uint8Array(bytes).buffer
  const ctx = new AudioContext()
  try {
    const buffer = await ctx.decodeAudioData(copy)
    const detector = await loadBeatDetector()
    if (detector) {
      try {
        return await suggestWithDetector(buffer, durationSec, detector)
      } catch {
        // Library path failed — fall through to legacy heuristic.
      }
    }
    return suggestLegacy(buffer)
  } catch {
    return legacyBeatMap(120)
  } finally {
    await ctx.close()
  }
}

async function loadBeatDetector(): Promise<BeatDetectorModule | null> {
  try {
    const mod = await import('web-audio-beat-detector')
    if (typeof mod.analyze !== 'function' || typeof mod.guess !== 'function') return null
    return {
      analyze: mod.analyze as BeatDetectorModule['analyze'],
      guess: mod.guess as BeatDetectorModule['guess'],
    }
  } catch {
    return null
  }
}

async function suggestWithDetector(
  buffer: AudioBuffer,
  durationSec: number,
  detector: BeatDetectorModule,
): Promise<BeatMapEntry[]> {
  const trackDur = Math.min(buffer.duration, durationSec > 0 ? durationSec : buffer.duration)
  const { bpm: guessedBpm, offset } = await detector.guess(
    buffer,
    0,
    trackDur,
    TEMPO_RANGE,
  )

  const readings = await windowedTempoReadings(buffer, trackDur, detector)
  const segments = fitTempoSegments(readings, guessedBpm)
  const beatOffsetSec = Math.max(0, Math.round(offset * 1000) / 1000)

  if (segments.length === 1) {
    return [
      {
        atSec: 0,
        bpm: segments[0].bpm,
        beatsPerBar: DEFAULT_BEATS_PER_BAR,
        beatOffsetSec,
      },
    ]
  }

  return segments.map((seg, i) => ({
    atSec: seg.atSec,
    bpm: seg.bpm,
    beatsPerBar: seg.beatsPerBar ?? DEFAULT_BEATS_PER_BAR,
    ...(i === 0 ? { beatOffsetSec } : {}),
  }))
}

async function windowedTempoReadings(
  buffer: AudioBuffer,
  durationSec: number,
  detector: BeatDetectorModule,
): Promise<TempoReading[]> {
  if (durationSec < MIN_WINDOW_SEC * 2) return []

  const readings: TempoReading[] = []
  for (let start = 0; start < durationSec - MIN_WINDOW_SEC; start += WINDOW_STEP_SEC) {
    const dur = Math.min(WINDOW_SEC, durationSec - start)
    if (dur < MIN_WINDOW_SEC) break
    try {
      const bpm = await detector.analyze(buffer, start, dur, TEMPO_RANGE)
      if (bpm >= TEMPO_RANGE.minTempo && bpm <= TEMPO_RANGE.maxTempo) {
        readings.push({ startSec: start, bpm })
      }
    } catch {
      // Skip unreadable window.
    }
  }
  return readings
}

function suggestLegacy(buffer: AudioBuffer): BeatMapEntry[] {
  const bpm = estimateBpm(buffer) ?? 120
  return legacyBeatMap(bpm)
}

function legacyBeatMap(bpm: number): BeatMapEntry[] {
  return [
    {
      atSec: 0,
      bpm: Math.round(bpm * 10) / 10,
      beatsPerBar: DEFAULT_BEATS_PER_BAR,
    },
  ]
}

/** Legacy onset-median BPM estimate — used when the detector library is unavailable. */
export function estimateBpmLegacy(buffer: AudioBuffer): number | null {
  return estimateBpm(buffer)
}

function estimateBpm(buffer: AudioBuffer): number | null {
  const data = buffer.getChannelData(0)
  const sampleRate = buffer.sampleRate
  const window = Math.floor(sampleRate * 0.02)
  const hop = Math.floor(window / 2)
  const energies: number[] = []
  for (let i = 0; i + window < data.length; i += hop) {
    let sum = 0
    for (let j = 0; j < window; j++) {
      const v = data[i + j]
      sum += v * v
    }
    energies.push(sum / window)
  }
  if (energies.length < 8) return null

  const mean = energies.reduce((a, b) => a + b, 0) / energies.length
  const threshold = mean * 1.35
  const onsetTimes: number[] = []
  for (let i = 1; i < energies.length; i++) {
    if (energies[i] > threshold && energies[i] > energies[i - 1]) {
      onsetTimes.push((i * hop) / sampleRate)
    }
  }
  if (onsetTimes.length < 4) return null

  const intervals: number[] = []
  for (let i = 1; i < onsetTimes.length; i++) {
    const dt = onsetTimes[i] - onsetTimes[i - 1]
    if (dt > 0.25 && dt < 1.2) intervals.push(dt)
  }
  if (!intervals.length) return null

  intervals.sort((a, b) => a - b)
  const median = intervals[Math.floor(intervals.length / 2)]
  const bpm = 60 / median
  if (bpm < 60 || bpm > 200) return null
  return bpm
}
