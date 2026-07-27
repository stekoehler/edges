/** Peak envelope for timeline waveform — decode once, cache by audioRef. */

export interface WaveformPeaks {
  peaks: Float32Array
  durationSec: number
  bucketCount: number
}

const peakCache = new Map<string, WaveformPeaks>()
let decodeGen = 0

export function clearWaveformCache(audioRef?: string) {
  if (audioRef) peakCache.delete(audioRef)
  else peakCache.clear()
}

export async function computeWaveformPeaks(
  blob: Blob,
  audioRef: string,
  bucketCount = 720,
): Promise<WaveformPeaks | null> {
  if (!blob.size) return null
  const cached = peakCache.get(audioRef)
  if (cached) return cached

  const gen = ++decodeGen
  if (typeof AudioContext === 'undefined') return null

  const ctx = new AudioContext()
  try {
    const bytes = new Uint8Array(await blob.arrayBuffer())
    const copy = new Uint8Array(bytes).buffer
    const buffer = await ctx.decodeAudioData(copy)
    if (gen !== decodeGen) return null

    const peaks = peaksFromBuffer(buffer, bucketCount)
    const result: WaveformPeaks = {
      peaks,
      durationSec: buffer.duration,
      bucketCount: peaks.length,
    }
    peakCache.set(audioRef, result)
    return result
  } catch {
    return null
  } finally {
    await ctx.close()
  }
}

function peaksFromBuffer(buffer: AudioBuffer, bucketCount: number): Float32Array {
  const channels = buffer.numberOfChannels
  const length = buffer.length
  const buckets = Math.max(32, Math.min(bucketCount, 4000))
  const block = Math.max(1, Math.floor(length / buckets))
  const peaks = new Float32Array(buckets)
  let max = 0

  for (let i = 0; i < buckets; i++) {
    const start = i * block
    const end = Math.min(length, start + block)
    let peak = 0
    for (let j = start; j < end; j++) {
      for (let c = 0; c < channels; c++) {
        const v = Math.abs(buffer.getChannelData(c)[j] ?? 0)
        if (v > peak) peak = v
      }
    }
    peaks[i] = peak
    if (peak > max) max = peak
  }

  if (max > 0) {
    for (let i = 0; i < buckets; i++) peaks[i] /= max
  }
  return peaks
}

/** @internal Test seam — peak bucketing from a decoded buffer. */
export function peaksFromAudioBufferForTest(buffer: AudioBuffer, bucketCount = 720): Float32Array {
  return peaksFromBuffer(buffer, bucketCount)
}

/** Sample normalized peak amplitude at a wall-clock second. */
export function peakAtSec(peaks: Float32Array, durationSec: number, sec: number): number {
  if (!peaks.length || durationSec <= 0) return 0
  const frac = Math.max(0, Math.min(1, sec / durationSec))
  const idx = frac * (peaks.length - 1)
  const i0 = Math.floor(idx)
  const i1 = Math.min(peaks.length - 1, i0 + 1)
  const t = idx - i0
  return peaks[i0] * (1 - t) + peaks[i1] * t
}
