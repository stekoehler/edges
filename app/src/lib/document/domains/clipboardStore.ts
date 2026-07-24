/** Event copy / paste / duplicate on the program document. */

import { get, writable } from 'svelte/store'

import { eventDurationSec } from '../../studio/durationDefaults'
import { findChapter } from '../../studio/chapters'
import {
  cloneEventAt,
  duplicateOffsetPos,
  duplicateStartSec,
} from '../../studio/eventEditor'
import { clampToRink, nextEventId } from '../../studio/placement'
import {
  formatPlacementHint,
  placementAfterEventHint,
  resolvePlacementStartSec,
} from '../../studio/placementTiming'
import { syncProgramIceCoverage } from '../../studio/syncProgramIceCoverage'
import type { Point, ProgramEvent } from '../../types'
import { program, updateProgram } from '../core'
import { activeChapterId } from './chapterUiStore'
import { rinkMenu } from './contextMenuStore'
import { flashPlacementNotice } from './placementStore'
import { selectedId } from './selectionStore'
import { currentTime } from './transportStore'

export const pasteRinkAnchor = writable<Point>({ x: 0, y: 0 })

/** Copied event for paste (deep clone without reusing id). */
export const eventClipboard = writable<ProgramEvent | null>(null)

export function copyEvent(id: string) {
  const doc = get(program)
  const event = doc?.events.find((e) => e.id === id)
  if (!event) return
  eventClipboard.set(structuredClone(event))
}

export function pasteEvent(anchorPos?: Point, startSec?: number): string | null {
  const clip = get(eventClipboard)
  const doc = get(program)
  if (!clip || !doc) return null

  const pos = clampToRink(anchorPos ?? get(pasteRinkAnchor))
  const durationSec = eventDurationSec(clip)
  const chapter = findChapter(doc.chapters, get(activeChapterId))
  const playheadAtPlace = get(currentTime)
  const t = resolvePlacementStartSec(doc.events, playheadAtPlace, durationSec, {
    chapter,
    musicDurationSec: doc.music.durationSec,
    explicitStartSec: startSec,
  })
  const newId = nextEventId(doc.events)
  const event = cloneEventAt(clip, newId, pos, t)

  updateProgram((d) => {
    const events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...d, events }
  })
  currentTime.set(t)
  const after = placementAfterEventHint(doc.events, playheadAtPlace, startSec)
  const code = clip.element?.code ?? clip.label ?? 'element'
  flashPlacementNotice(formatPlacementHint(t, after, code))
  selectedId.set(newId)
  rinkMenu.set(null)
  syncProgramIceCoverage()
  return newId
}

export function duplicateEvent(id: string): string | null {
  const doc = get(program)
  const source = doc?.events.find((e) => e.id === id)
  if (!source || !doc) return null

  const newId = nextEventId(doc.events)
  const event = cloneEventAt(
    source,
    newId,
    duplicateOffsetPos(source),
    duplicateStartSec(source),
  )

  updateProgram((d) => {
    const events = [...d.events, event].sort((a, b) => a.time.startSec - b.time.startSec)
    return { ...d, events }
  })
  selectedId.set(newId)
  rinkMenu.set(null)
  syncProgramIceCoverage()
  return newId
}
