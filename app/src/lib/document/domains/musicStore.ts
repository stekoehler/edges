/** Music attachment, playback URL, and loaded audio accessors. */

import { get, writable } from 'svelte/store'

import { attachMusicToProgram } from '../../music/attachMusic'
import type { LoadedPackage } from '../../types'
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
    program: attached.program,
    audioBlob: attached.blob,
    musicMissing: false,
  }
  setPackage(pkg, { checkpointLabel: `Attached ${file.name}` })
}

export async function clearMusic(): Promise<void> {
  const doc = get(program)
  if (!doc) return
  const durationSec = doc.music.durationSec
  updateProgram(
    (d) => ({
      ...d,
      music: {
        durationSec,
        beatMap: d.music.beatMap,
        phrases: d.music.phrases,
      },
    }),
    { recordHistory: true },
  )
  const cleared = get(program)
  if (!cleared) return
  const pkg = await documentStorage.workspaceLoadedPackage(cleared)
  setPackage(pkg, { checkpointLabel: 'Removed music' })
}

export function getLoadedAudioBytes(): Promise<Uint8Array | undefined> {
  const blob = get(loaded)?.audioBlob
  if (!blob) return Promise.resolve(undefined)
  return documentStorage.audioBytesFromBlob(blob)
}

export function getLoadedAudioMime(): string {
  return documentStorage.mimeFromLoadedAudio(get(loaded)?.audioBlob)
}
