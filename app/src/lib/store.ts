import { get, writable } from 'svelte/store'

import { elementValue } from './engine/score'
import {
  clampToRink,
  inferEventFromPlacement,
  nextEventId,
  type PlacementPayload,
} from './studio/placement'
import { normalizeAthleteProfile, type AthleteProfile } from './types-athlete'
import type { LoadedPackage, Point, ProgramDocument, ProgramEvent } from './types'

export const loaded = writable<LoadedPackage | null>(null)
export const program = writable<ProgramDocument | null>(null)
export const athleteProfile = writable<AthleteProfile | null>(null)
export const audioUrl = writable<string | null>(null)
export const currentTime = writable(0)
export const selectedId = writable<string | null>(null)
export const drawMode = writable(false)
export const isPlaying = writable(false)

/** Code built in the design bar — available for place / drag / context menu. */
export const builderPreview = writable<PlacementPayload | null>(null)

/** Armed placement: next rink click places this element. @deprecated use placementGhost */
export const pendingPlacement = writable<PlacementPayload | null>(null)

/** Highlighted element being dragged onto the rink before commit. */
export const placementGhost = writable<{
  payload: PlacementPayload
  pos: Point
} | null>(null)

/** Right-click menu anchor on the rink (viewport coords + rink meters). */
export const rinkMenu = writable<{
  clientX: number
  clientY: number
  rinkPos: Point
} | null>(null)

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
  pendingPlacement.set(null)
  builderPreview.set(null)
  rinkMenu.set(null)
  placementGhost.set(null)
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

export function setBuilderPreview(payload: PlacementPayload | null) {
  builderPreview.set(payload)
}

export function armPlacement(payload: PlacementPayload) {
  beginPlacementGhost(payload)
}

export function beginPlacementGhost(payload: PlacementPayload, pos: Point = { x: 0, y: 0 }) {
  placementGhost.set({ payload, pos: clampToRink(pos) })
  pendingPlacement.set(null)
  drawMode.set(false)
  rinkMenu.set(null)
}

export function movePlacementGhost(pos: Point) {
  placementGhost.update((g) => (g ? { ...g, pos: clampToRink(pos) } : g))
}

export function commitPlacementGhost(): string | null {
  const g = get(placementGhost)
  if (!g) return null
  placementGhost.set(null)
  return placeElementAt(g.payload, g.pos)
}

export function clearPlacement() {
  pendingPlacement.set(null)
  placementGhost.set(null)
  rinkMenu.set(null)
}

export function placeElementAt(
  payload: PlacementPayload,
  pos: Point,
  startSec?: number,
): string | null {
  let newId: string | null = null
  program.update((doc) => {
    if (!doc) return doc
    const rinkPos = clampToRink(pos)
    const inferred = inferEventFromPlacement(payload.code, payload.mode)
    const id = nextEventId(doc.events)
    newId = id
    const t = startSec ?? get(currentTime)
    const bv =
      inferred.element?.code != null ? elementValue(inferred.element.code, doc) : null
    const event: ProgramEvent = {
      id,
      kind: inferred.kind,
      label: inferred.label ?? payload.code,
      time: { startSec: Math.max(0, t), durationSec: inferred.kind === 'element' ? 1.6 : 2 },
      entry: { pos: rinkPos },
      exit: { pos: rinkPos },
      ...(inferred.element
        ? {
            element: {
              ...inferred.element,
              plannedBaseValue: bv ?? undefined,
            },
          }
        : {}),
    }
    const events = [...doc.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...doc, events }
  })
  if (newId) {
    selectedId.set(newId)
    pendingPlacement.set(null)
    rinkMenu.set(null)
  }
  return newId
}

export function moveEventStart(id: string, startSec: number) {
  program.update((doc) => {
    if (!doc) return doc
    const max = doc.music.durationSec
    const t = Math.round(Math.max(0, Math.min(max, startSec)) * 10) / 10
    const events = doc.events
      .map((e) => (e.id === id ? { ...e, time: { ...e.time, startSec: t } } : e))
      .sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...doc, events }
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
