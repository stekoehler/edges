import type { BeatMapEntry } from './types'

/** Assist-only beat suggestion from audio bytes — modest BPM estimate, not ground truth. */
export async function suggestBeatMap(
  audioBytes: ArrayBuffer | Uint8Array,
  durationSec: number,
  mime = 'audio/mpeg',
): Promise<BeatMapEntry[]> {
  if (typeof AudioContext === 'undefined') {
    return [{ atSec: 0, bpm: 120, beatsPerBar: 4 }]
  }
  const bytes = audioBytes instanceof Uint8Array ? audioBytes : new Uint8Array(audioBytes)
  const copy = new Uint8Array(bytes).buffer
  const ctx = new AudioContext()
  try {
    const buffer = await ctx.decodeAudioData(copy)
    const bpm = estimateBpm(buffer) ?? 120
    return [{ atSec: 0, bpm: Math.round(bpm * 10) / 10, beatsPerBar: 4 }]
  } catch {
    return [{ atSec: 0, bpm: 120, beatsPerBar: 4 }]
  } finally {
    await ctx.close()
  }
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
