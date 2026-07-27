/** Waveform peak bucketing + timeline sampling. */

import { peakAtSec, peaksFromAudioBufferForTest } from '../src/lib/music/waveform'

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

function makeSineBuffer(durationSec = 1, sampleRate = 8000, frequency = 440): AudioBuffer {
  const length = Math.floor(durationSec * sampleRate)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const sample = Math.sin((2 * Math.PI * frequency * i) / sampleRate)
    left[i] = sample
    right[i] = sample * 0.5
  }
  return {
    numberOfChannels: 2,
    length,
    duration: durationSec,
    sampleRate,
    getChannelData(channel: number) {
      return channel === 0 ? left : right
    },
  } as AudioBuffer
}

const peaks = peaksFromAudioBufferForTest(makeSineBuffer(), 64)
assert(peaks.length === 64, 'bucket count')
assert(Math.max(...peaks) > 0.9, 'sine normalizes to full scale')
assert(peakAtSec(peaks, 1, 0.25) > 0.05, 'mid-file sample has amplitude')
assert(peakAtSec(peaks, 0, 0.5) === 0, 'zero duration returns flat')

const silent = peaksFromAudioBufferForTest(makeSineBuffer(1, 8000, 0), 32)
assert(Math.max(...silent) === 0, 'silent buffer stays flat')

console.log('[SUCCESS]: waveform-test passed')
