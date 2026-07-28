/** @commercial Rinkside surface — see app/rinkside/README.md */

import { get } from 'svelte/store'
import { currentTime } from '../lib/document/domains/transportStore'
import {
  buildPlaybackNowLabel,
  buildSequenceOrderIndex,
  findEventAtPlayhead,
  findGlideContextAtPlayhead,
  getBoardsLiveNotes,
  getChapterizedSequence,
  getMapPaths,
  getProgramChapters,
  getProgramNotes,
  getProgramTitle,
  getSequenceWindowEvents,
  getSortedEvents,
  programEventLabel,
  resolveSessionChapter,
  resolveSessionFocusEventId,
  type ChapterizedSequence,
  type GlideContext,
  type MapPathEvent,
} from '../lib/document/read'
import { program } from '../lib/document/subscribe'
import type { ProgramDocument, ProgramEvent, Annotation, ProgramChapter } from '../lib/types'

export type RinksideSessionScopeKind = 'chapter' | 'window' | 'full'

export interface RinksideSessionScope {
  kind: RinksideSessionScopeKind
  chapter: ProgramChapter | null
  focusEventId: string | null
  windowEventIds: readonly string[]
}

export interface RinksideProjectionSnapshot {
  doc: ProgramDocument | null
  title: string
  notes: string
  eventCount: number
  chapterCount: number
  chapterizedSequence: ChapterizedSequence
  sequenceOrderIndex: ReadonlyMap<string, number>
  sessionScope: RinksideSessionScope
  mapPaths: MapPathEvent[]
  playheadSec: number
  activeEvent: ProgramEvent | null
  activeEventLabel: string
  glideContext: GlideContext | null
  playbackNowLabel: string
  boardsLiveNotes: Annotation[]
}

function buildSessionScope(
  doc: ProgramDocument | null,
  playheadSec: number,
  activeEvent: ProgramEvent | null,
  glideContext: GlideContext | null,
): RinksideSessionScope {
  const focusEventId = resolveSessionFocusEventId(doc, playheadSec, activeEvent, glideContext)
  const hasChapters = getProgramChapters(doc).length > 0
  if (hasChapters) {
    return {
      kind: 'chapter',
      chapter: resolveSessionChapter(doc, playheadSec, activeEvent),
      focusEventId,
      windowEventIds: [],
    }
  }
  if (focusEventId) {
    return {
      kind: 'window',
      chapter: null,
      focusEventId,
      windowEventIds: getSequenceWindowEvents(doc, focusEventId).map((event) => event.id),
    }
  }
  return { kind: 'full', chapter: null, focusEventId: null, windowEventIds: [] }
}

export function snapshotRinksideProjection(
  doc: ProgramDocument | null,
  playheadSec: number,
): RinksideProjectionSnapshot {
  const activeEvent = findEventAtPlayhead(doc, playheadSec)
  const glideContext = activeEvent ? null : findGlideContextAtPlayhead(doc, playheadSec)
  const chapterizedSequence = getChapterizedSequence(doc)
  const playbackNowLabel = buildPlaybackNowLabel(activeEvent, glideContext)
  const sessionScope = buildSessionScope(doc, playheadSec, activeEvent, glideContext)
  return {
    doc,
    title: getProgramTitle(doc),
    notes: getProgramNotes(doc),
    eventCount: getSortedEvents(doc).length,
    chapterCount: chapterizedSequence.chapters.length,
    chapterizedSequence,
    sequenceOrderIndex: buildSequenceOrderIndex(doc),
    sessionScope,
    mapPaths: getMapPaths(doc),
    playheadSec,
    activeEvent,
    activeEventLabel: activeEvent ? programEventLabel(activeEvent) : '—',
    glideContext,
    playbackNowLabel,
    boardsLiveNotes: getBoardsLiveNotes(doc),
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
