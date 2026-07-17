import { writable } from 'svelte/store'

import type { LoadedPackage, ProgramDocument, ProgramEvent } from './types'

export const loaded = writable<LoadedPackage | null>(null)
export const program = writable<ProgramDocument | null>(null)
export const audioUrl = writable<string | null>(null)
export const currentTime = writable(0)
export const selectedId = writable<string | null>(null)
export const drawMode = writable(false)
export const isPlaying = writable(false)

export function setPackage(pkg: LoadedPackage) {
  loaded.set(pkg)
  program.set(pkg.program)
  audioUrl.update((old) => {
    if (old) URL.revokeObjectURL(old)
    return pkg.audioBlob ? URL.createObjectURL(pkg.audioBlob) : null
  })
  currentTime.set(0)
  isPlaying.set(false)
  selectedId.set(null)
}

export function updateEvent(id: string, patch: Partial<ProgramEvent>) {
  program.update((doc) => {
    if (!doc) return doc
    return {
      ...doc,
      events: doc.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }
  })
}

export function addPathPoint(eventId: string, point: { x: number; y: number }) {
  program.update((doc) => {
    if (!doc) return doc
    return {
      ...doc,
      events: doc.events.map((e) => {
        if (e.id !== eventId) return e
        const path = [...(e.path ?? []), point]
        return { ...e, path }
      }),
    }
  })
}
