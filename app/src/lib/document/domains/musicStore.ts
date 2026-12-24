/** Music attachment, playback URL, and loaded audio accessors. */

import { get, writable } from 'svelte/store'

import { applyAttachedMusic, attachMusicToProgram } from '../../music/attachMusic'
import { programAudioBlob } from '../../music/programAudio'
import type { LoadedPackage, ProgramDocument } from '../../types'
import { loaded, program, registerPackageLoadEffect, setPackage, updateProgram } from '../core'
import { documentStorage } from '../storage/browser'
import { registerUiReset } from '../resetRegistry'

export const audioUrl = writable<string | null>(null)

export const musicNotice = writable<string | null>(null)

registerPackageLoadEffect((pkg) => {
  audioUrl.update((old) => {
    if (old) URL.revokeObjectURL(old)
    return pkg.audioBlob ? URL.createObjectURL(pkg.audioBlob) : null
  })
  musicNotice.set(
    pkg.musicMissing ? 'Music not bundled — import or re-link audio' : null,
  )
})

registerUiReset(() => {
  audioUrl.update((old) => {
    if (old) URL.revokeObjectURL(old)
    return null
  })
  musicNotice.set(null)
})

export async function attachMusic(file: File): Promise<void> {
  const doc = get(program)
  if (!doc) throw new Error('No program loaded')
  const attached = await attachMusicToProgram(doc, file)
  await documentStorage.cacheAudioBlob(
    attached.audioRef,
    attached.blob,
    attached.mime,
    attached.sourceLabel,
  )
  // Reading a long song takes a moment. Apply it to the program as it is now, not as it was then.
  const current = get(program)
  if (!current || current.documentId !== doc.documentId) {
    throw new Error('Another program was opened while the music was loading, so it was not attached.')
  }
  const withSong = (d: ProgramDocument) => applyAttachedMusic(d, attached)
  const pkg: LoadedPackage = {
    manifest: get(loaded)?.manifest ?? {
      packageVersion: '1.0',
      format: 'edges',
      createdUtc: new Date().toISOString(),
      program: {
        filename: 'program.json',
        formatVersion: doc.formatVersion,
        title: doc.meta?.title,
      },
      assets: [],
    },
    program: withSong(current),
    audioBlob: attached.blob,
    musicMissing: false,
    musicInFile: true,
  }
  setPackage(pkg, { checkpointLabel: `Attached ${file.name}`, rewriteHistory: withSong })
}

export async function clearMusic(): Promise<void> {
  const doc = get(program)
  if (!doc) return
  const withoutSong = (d: ProgramDocument): ProgramDocument => ({
    ...d,
    music: {
      durationSec: d.music.durationSec,
      beatMap: d.music.beatMap,
      phrases: d.music.phrases,
    },
  })
  updateProgram(withoutSong, { recordHistory: false })
  const cleared = get(program)
  if (!cleared) return
  const pkg = await documentStorage.workspaceLoadedPackage(cleared)
  setPackage(pkg, { checkpointLabel: 'Removed music', rewriteHistory: withoutSong })
}

/** The loaded program's real music — undefined when it is missing, never placeholder silence. */
export function getLoadedAudioBytes(): Promise<Uint8Array | undefined> {
  const blob = programAudioBlob(get(loaded))
  if (!blob) return Promise.resolve(undefined)
  return documentStorage.audioBytesFromBlob(blob)
}

export function getLoadedAudioMime(): string {
  return documentStorage.mimeFromLoadedAudio(get(loaded)?.audioBlob)
}
