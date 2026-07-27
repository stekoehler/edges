/**
 * Read-only document projections — pure helpers for Rinkside and tests.
 *
 * **Mutability:** This module cannot mutate the document (no `updateProgram`, no domain
 * mutators, no `program` writable — R4 CI). Editing is a separate import:
 * `document/mutations.ts`.
 *
 * **Reactivity:** Functions take `ProgramDocument | null` snapshots. For live UI (e.g.
 * Rinkside playback), subscribe to `program` from `document/subscribe.ts` and pass
 * `get(program)` into these helpers inside `$derived` or `.subscribe()`.
 */

import { eventEndSec, eventInChapter, sortChapters } from '../studio/chapters'
import { eventsByTime } from '../studio/pathDraw'
import type {
  Annotation,
  PathCurve,
  Point,
  ProgramChapter,
  ProgramDocument,
  ProgramEvent,
} from '../types'

export function getProgramEvents(doc: ProgramDocument | null): ProgramEvent[] {
  return doc?.events ?? []
}

export function getProgramAnnotations(doc: ProgramDocument | null): Annotation[] {
  return doc?.annotations ?? []
}

export function getProgramChapters(doc: ProgramDocument | null): ProgramChapter[] {
  return doc?.chapters ?? []
}

/** Competition / ruleset context on the program document. */
export function getProgramContext(doc: ProgramDocument | null) {
  return doc?.competition
}

export function getProgramTitle(doc: ProgramDocument | null): string {
  return doc?.meta?.title?.trim() || 'Untitled program'
}

/** Program-wide handoff notes (`meta.notes`) — not timeline annotations. */
export function getProgramNotes(doc: ProgramDocument | null): string {
  return doc?.meta?.notes?.trim() ?? ''
}

export function getProgramMusicDuration(doc: ProgramDocument | null): number {
  return doc?.music?.durationSec ?? 0
}

/** Time-ordered sequence events. */
export function getSortedEvents(doc: ProgramDocument | null): ProgramEvent[] {
  return eventsByTime(getProgramEvents(doc))
}

export interface ChapterizedSequence {
  chapters: Array<{ chapter: ProgramChapter; events: ProgramEvent[] }>
  unchaptered: ProgramEvent[]
}

/**
 * Sequence grouped by chapters when chapters exist; otherwise all events in `unchaptered`.
 */
export function getChapterizedSequence(doc: ProgramDocument | null): ChapterizedSequence {
  const events = getSortedEvents(doc)
  const chapters = sortChapters(getProgramChapters(doc))
  if (!chapters.length) {
    return { chapters: [], unchaptered: events }
  }

  const chapterBuckets = chapters.map((chapter) => ({
    chapter,
    events: events.filter((event) => eventInChapter(event, chapter)),
  }))
  const inAnyChapter = new Set(
    chapterBuckets.flatMap((bucket) => bucket.events.map((event) => event.id)),
  )
  const unchaptered = events.filter((event) => !inAnyChapter.has(event.id))
  return { chapters: chapterBuckets, unchaptered }
}

/** Event whose clip contains `timeSec` in `[start, end)`. */
export function findEventAtPlayhead(
  doc: ProgramDocument | null,
  timeSec: number,
): ProgramEvent | null {
  for (const event of getSortedEvents(doc)) {
    const start = event.time.startSec
    const end = eventEndSec(event)
    if (timeSec >= start && timeSec < end) return event
  }
  return null
}

export function programEventLabel(event: ProgramEvent): string {
  return event.element?.code ?? event.label ?? event.id
}

/** Glide between elements — playhead in `[previousEnd, nextStart)`. */
export interface GlideContext {
  previousEvent: ProgramEvent
  nextEvent: ProgramEvent
  gapStartSec: number
  gapEndSec: number
  /** 0 at gap start, 1 at next element start. */
  progress: number
  pastMidpoint: boolean
}

export function findGlideContextAtPlayhead(
  doc: ProgramDocument | null,
  timeSec: number,
): GlideContext | null {
  const events = getSortedEvents(doc)
  for (let index = 0; index < events.length - 1; index++) {
    const previousEvent = events[index]
    const nextEvent = events[index + 1]
    const gapStartSec = eventEndSec(previousEvent)
    const gapEndSec = nextEvent.time.startSec
    if (gapEndSec <= gapStartSec + 1e-6) continue
    if (timeSec >= gapStartSec && timeSec < gapEndSec) {
      const span = gapEndSec - gapStartSec
      const progress = span > 0 ? (timeSec - gapStartSec) / span : 0
      return {
        previousEvent,
        nextEvent,
        gapStartSec,
        gapEndSec,
        progress,
        pastMidpoint: progress >= 0.5,
      }
    }
  }
  return null
}

/** Header / transport label for current playback focus (hold or glide handoff). */
export function buildPlaybackNowLabel(
  activeEvent: ProgramEvent | null,
  glide: GlideContext | null,
): string {
  if (activeEvent) return `now: ${programEventLabel(activeEvent)}`
  if (!glide) return ''
  const to = programEventLabel(glide.nextEvent)
  if (glide.pastMidpoint) return `now: → ${to}`
  const from = programEventLabel(glide.previousEvent)
  return `now: ${from} → ${to}`
}

/** Timeline annotations linked to an event (read-only). */
export function getAnnotationsForEvent(
  doc: ProgramDocument | null,
  eventId: string,
): Annotation[] {
  return getProgramAnnotations(doc).filter((a) => a.anchor.eventId === eventId)
}

export interface MapPathEvent {
  id: string
  label: string
  startSec: number
  path?: Point[]
  pathCurve?: PathCurve
  entry?: ProgramEvent['entry']
  exit?: ProgramEvent['exit']
}

/** Events with rink geometry for read-only map rendering. */
export function getMapPaths(doc: ProgramDocument | null): MapPathEvent[] {
  return getSortedEvents(doc)
    .filter((event) => Boolean(event.path?.length || event.pathCurve))
    .map((event) => ({
      id: event.id,
      label: event.element?.code ?? event.label ?? event.id,
      startSec: event.time.startSec,
      path: event.path,
      pathCurve: event.pathCurve,
      entry: event.entry,
      exit: event.exit,
    }))
}
