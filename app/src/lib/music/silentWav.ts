/** Minimal silent WAV for in-studio timeline transport (never embedded in exports). */

export function makeSilentWav(durationSec = 1, sampleRate = 22050): Uint8Array {
  const nFrames = Math.max(1, Math.round(durationSec * sampleRate))
  const dataSize = nFrames * 2
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  return new Uint8Array(buffer)
}

/** Remembered so placeholder silence can always be told apart from a coach's real track. */
const placeholders = new WeakSet<Blob>()

export function silentWavBlob(durationSec = 150): Blob {
  const blob = new Blob([makeSilentWav(durationSec)], { type: 'audio/wav' })
  placeholders.add(blob)
  return blob
}

export function isPlaceholderAudio(blob: Blob): boolean {
  return placeholders.has(blob)
}
