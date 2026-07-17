import { writable } from 'svelte/store'

import { normalizeAthleteProfile, type AthleteProfile } from './types-athlete'
import type { LoadedPackage, ProgramDocument, ProgramEvent } from './types'

export const loaded = writable<LoadedPackage | null>(null)
export const program = writable<ProgramDocument | null>(null)
export const athleteProfile = writable<AthleteProfile | null>(null)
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

export function updateElement(id: string, patch: Partial<NonNullable<ProgramEvent['element']>>) {
  program.update((doc) => {
    if (!doc) return doc
    return {
      ...doc,
      events: doc.events.map((e) => {
        if (e.id !== id || !e.element) return e
        return { ...e, element: { ...e.element, ...patch } }
      }),
    }
  })
}

export function setAthleteProfile(profile: AthleteProfile) {
  athleteProfile.set(profile)
  try {
    localStorage.setItem('edges.studio.athlete.v1', JSON.stringify(profile))
  } catch {
    /* ignore */
  }
}

export function loadAthleteProfile(): AthleteProfile | null {
  try {
    const raw = localStorage.getItem('edges.studio.athlete.v1')
    if (raw) return JSON.parse(raw) as AthleteProfile
  } catch {
    /* ignore */
  }
  return null
}

export function toggleRosterCode(category: 'jumps' | 'spins' | 'steps', code: string) {
  athleteProfile.update((p) => {
    if (!p) return p
    const roster = { ...p.roster }
    roster[category] = roster[category].map((e) =>
      e.code === code ? { ...e, enabled: e.enabled === false } : e,
    )
    const next = { ...p, roster }
    try {
      localStorage.setItem('edges.studio.athlete.v1', JSON.stringify(next))
    } catch {
      /* ignore */
    }
    return next
  })
}

export function importAthleteProfile(raw: AthleteProfile) {
  const profile = normalizeAthleteProfile(raw)
  setAthleteProfile(profile)
  return profile
}

export async function ensureAthleteProfile() {
  const cached = loadAthleteProfile()
  if (cached) {
    athleteProfile.set(cached)
    return cached
  }
  try {
    const res = await fetch('/demo/athlete.example.json')
    if (res.ok) {
      const data = (await res.json()) as AthleteProfile
      return importAthleteProfile(data)
    }
  } catch {
    /* optional */
  }
  return null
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
