/** @commercial Rinkside surface — see app/rinkside/README.md */

import { get } from 'svelte/store'
import { currentTime } from '../lib/document/domains/transportStore'
import {
  buildPlaybackNowLabel,
  findEventAtPlayhead,
  findGlideContextAtPlayhead,
  getChapterizedSequence,
  getMapPaths,
  getProgramNotes,
  getProgramTitle,
  getSortedEvents,
  programEventLabel,
  type ChapterizedSequence,
  type GlideContext,
  type MapPathEvent,
} from '../lib/document/read'
import { program } from '../lib/document/subscribe'
import type { ProgramDocument, ProgramEvent } from '../lib/types'

export interface RinksideProjectionSnapshot {
  doc: ProgramDocument | null
  title: string
  notes: string
  eventCount: number
  chapterCount: number
  chapterizedSequence: ChapterizedSequence
  mapPaths: MapPathEvent[]
  playheadSec: number
  activeEvent: ProgramEvent | null
  activeEventLabel: string
  glideContext: GlideContext | null
  playbackNowLabel: string
}

export function snapshotRinksideProjection(
  doc: ProgramDocument | null,
  playheadSec: number,
): RinksideProjectionSnapshot {
  const activeEvent = findEventAtPlayhead(doc, playheadSec)
  const glideContext = activeEvent ? null : findGlideContextAtPlayhead(doc, playheadSec)
  const chapterizedSequence = getChapterizedSequence(doc)
  const playbackNowLabel = buildPlaybackNowLabel(activeEvent, glideContext)
  return {
    doc,
    title: getProgramTitle(doc),
    notes: getProgramNotes(doc),
    eventCount: getSortedEvents(doc).length,
    chapterCount: chapterizedSequence.chapters.length,
    chapterizedSequence,
    mapPaths: getMapPaths(doc),
    playheadSec,
    activeEvent,
    activeEventLabel: activeEvent ? programEventLabel(activeEvent) : '—',
    glideContext,
    playbackNowLabel,
  }
}

export function readRinksideProjection(): RinksideProjectionSnapshot {
  return snapshotRinksideProjection(get(program), get(currentTime))
}

export interface RinksideProjectionHandle {
  subscribe(listener: (snapshot: RinksideProjectionSnapshot) => void): () => void
  getSnapshot(): RinksideProjectionSnapshot
}

/** Reactive read-only bridge for Rinkside surfaces (RS-2 panes consume this). */
export function createRinksideProjection(): RinksideProjectionHandle {
  let doc = get(program)
  let playheadSec = get(currentTime)
  const listeners = new Set<(snapshot: RinksideProjectionSnapshot) => void>()

  const emit = () => {
    const snapshot = snapshotRinksideProjection(doc, playheadSec)
    for (const listener of listeners) listener(snapshot)
  }

  const unsubProgram = program.subscribe((value) => {
    doc = value
    emit()
  })
  const unsubTime = currentTime.subscribe((value) => {
    playheadSec = value
    emit()
  })

  return {
    subscribe(listener) {
      listeners.add(listener)
      listener(snapshotRinksideProjection(doc, playheadSec))
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          unsubProgram()
          unsubTime()
        }
      }
    },
    getSnapshot() {
      return snapshotRinksideProjection(doc, playheadSec)
    },
  }
}
