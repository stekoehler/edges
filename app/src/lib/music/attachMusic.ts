import { clampChapter } from '../studio/chapters'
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

/**
 * Apply a resolved audio attachment to the document — pure, no file I/O, so it's directly
 * testable without a working audio decoder (durationFromAudioBytes needs a real `document`/
 * `Audio` element, unavailable under vite-node).
 *
 * Replacing the audio with a genuinely different file (different content digest) means the beat
 * grid / phrase markers describe a track that no longer exists — carrying them forward silently
 * left the beat-snap grid and phrase markers rendering against imaginary data with no indication
 * anything changed. Re-attaching the exact same file (same digest) keeps them. Existing chapters
 * may also extend past a shorter replacement track's actual length.
 */
export function applyAttachedMusic(
  doc: ProgramDocument,
  attachment: { audioRef: string; durationSec: number; sourceLabel: string },
): ProgramDocument {
  const program: ProgramDocument = structuredClone(doc)
  const isReplacement =
    Boolean(program.music?.audioRef) && program.music.audioRef !== attachment.audioRef
  program.music = {
    ...program.music,
    audioRef: attachment.audioRef,
    durationSec: attachment.durationSec,
    sourceLabel: attachment.sourceLabel,
    beatMap: isReplacement ? undefined : program.music.beatMap,
    phrases: isReplacement ? undefined : program.music.phrases,
  }
  if (program.chapters?.length) {
    program.chapters = program.chapters.map((chapter) =>
      clampChapter(chapter, attachment.durationSec),
    )
  }
  return program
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
  const roundedDuration = Math.round(durationSec * 1000) / 1000
  const program = applyAttachedMusic(doc, {
    audioRef,
    durationSec: roundedDuration,
    sourceLabel: file.name,
  })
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
