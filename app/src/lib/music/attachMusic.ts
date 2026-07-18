import type { ProgramDocument } from '../types'
import {
  audioRefFromDigest,
  durationFromAudioBytes,
  normalizeAudioMime,
  sha256HexBytes,
} from './audioMeta'

export interface AttachedMusic {
  blob: Blob
  bytes: Uint8Array
  mime: string
  durationSec: number
  audioRef: string
  sourceLabel: string
  program: ProgramDocument
}

export async function attachMusicToProgram(
  doc: ProgramDocument,
  file: File,
): Promise<AttachedMusic> {
  const mime = normalizeAudioMime(file)
  if (!mime.startsWith('audio/')) {
    throw new Error(`Unsupported audio type: ${file.type || file.name}`)
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const digest = await sha256HexBytes(bytes)
  const durationSec = await durationFromAudioBytes(bytes.buffer, mime)
  if (durationSec <= 0) {
    throw new Error('Could not determine audio duration')
  }
  const audioRef = audioRefFromDigest(digest)
  const program: ProgramDocument = structuredClone(doc)
  program.music = {
    ...program.music,
    audioRef,
    durationSec: Math.round(durationSec * 1000) / 1000,
    sourceLabel: file.name,
  }
  return {
    blob: new Blob([bytes], { type: mime }),
    bytes,
    mime,
    durationSec: program.music.durationSec,
    audioRef,
    sourceLabel: file.name,
    program,
  }
}
