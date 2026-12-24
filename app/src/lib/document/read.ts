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
import { toSvg } from '../rink/coords'
import { markerGlyphForEvent } from '../studio/placement'

export const BOARDS_NOTE_ROLE_GENERAL = 'boards_general'
export const BOARDS_NOTE_ROLE_TIMED = 'boards_timed'
export const BOARDS_NOTE_ROLES = [BOARDS_NOTE_ROLE_GENERAL, BOARDS_NOTE_ROLE_TIMED] as const

export type BoardsNoteKind = 'general' | 'timestamped'

export { eventInChapter } from '../studio/chapters'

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

/** 1-based running order index keyed by event id (global sequence, not chapter-relative). */
export function buildSequenceOrderIndex(doc: ProgramDocument | null): ReadonlyMap<string, number> {
  const index = new Map<string, number>()
  getSortedEvents(doc).forEach((event, i) => {
    index.set(event.id, i + 1)
  })
  return index
}

export const RINKSIDE_TRANSPORT_SNAP_THRESHOLD_SEC = 1.5

export interface SnapTransportSecOptions {
  /** Max distance to nearest element start (seconds). */
  thresholdSec?: number
}

/** Snap scrub release to the nearest element start within threshold. */
export function snapTransportSecToEventStart(
  doc: ProgramDocument | null,
  sec: number,
  options: SnapTransportSecOptions = {},
): number {
  const thresholdSec = options.thresholdSec ?? RINKSIDE_TRANSPORT_SNAP_THRESHOLD_SEC
  const starts = getSortedEvents(doc).map((event) => event.time.startSec)
  if (!starts.length) return sec

  let nearest = starts[0]
  let nearestDist = Math.abs(sec - nearest)
  for (let i = 1; i < starts.length; i++) {
    const start = starts[i]
    const dist = Math.abs(sec - start)
    if (dist < nearestDist) {
      nearest = start
      nearestDist = dist
    }
  }
  return nearestDist <= thresholdSec ? nearest : sec
}

/** Previous or next element start for coarse keyboard scrub (delta -1 | 1). */
export function stepTransportToAdjacentEventStart(
  doc: ProgramDocument | null,
  sec: number,
  delta: -1 | 1,
): number {
  const events = getSortedEvents(doc)
  if (!events.length) return sec

  const starts = events.map((event) => event.time.startSec)
  const active = findEventAtPlayhead(doc, sec)
  let anchorIndex = active ? events.findIndex((event) => event.id === active.id) : -1
  if (anchorIndex < 0) {
    anchorIndex = 0
    for (let i = 0; i < events.length; i++) {
      if (events[i].time.startSec <= sec + 1e-6) anchorIndex = i
      else break
    }
  }

  const targetIndex = Math.max(0, Math.min(events.length - 1, anchorIndex + delta))
  return starts[targetIndex]
}

/** Previous or next chapter start for the Rinkside transport chapter rail (delta -1 | 1). */
export function stepTransportToAdjacentChapterStart(
  doc: ProgramDocument | null,
  sec: number,
  delta: -1 | 1,
): number {
  const chapters = sortChapters(getProgramChapters(doc))
  if (!chapters.length) return sec

  let anchorIndex = chapters.findIndex(
    (chapter) => sec >= chapter.startSec && sec < chapter.endSec,
  )
  if (anchorIndex < 0) {
    anchorIndex = 0
    for (let i = 0; i < chapters.length; i++) {
      if (chapters[i].startSec <= sec + 1e-6) anchorIndex = i
      else break
    }
  }

  const targetIndex = Math.max(0, Math.min(chapters.length - 1, anchorIndex + delta))
  return chapters[targetIndex].startSec
}

export interface ChapterizedSequence {
  chapters: Array<{ chapter: ProgramChapter; events: ProgramEvent[] }>
  unchaptered: ProgramEvent[]
}

/**
 * Sequence grouped by chapters when chapters exist; otherwise all events in `unchaptered`.
 *
 * An event can straddle a chapter boundary (`eventInChapter` is an overlap test, and chapters
 * themselves don't overlap each other) — it must still land in exactly one bucket, never both,
 * or the coach-handoff PDF prints it twice under two different chapter headings. Ownership goes
 * to whichever chapter's span contains the event's *start* time (later chapter wins on an exact
 * tie), matching the same primary-chapter rule already used for the rink-marker ring
 * (`resolveEventChapterIndex`); falls back to the first chapter it overlaps if its start
 * precedes every chapter it touches.
 */
export function getChapterizedSequence(doc: ProgramDocument | null): ChapterizedSequence {
  const events = getSortedEvents(doc)
  const chapters = sortChapters(getProgramChapters(doc))
  if (!chapters.length) {
    return { chapters: [], unchaptered: events }
  }

  const chapterBuckets = chapters.map((chapter) => ({ chapter, events: [] as ProgramEvent[] }))
  const unchaptered: ProgramEvent[] = []

  for (const event of events) {
    const overlapping = chapters
      .map((chapter, index) => ({ chapter, index }))
      .filter(({ chapter }) => eventInChapter(event, chapter))
    if (!overlapping.length) {
      unchaptered.push(event)
      continue
    }
    const containing = overlapping.filter(
      ({ chapter }) => event.time.startSec >= chapter.startSec && event.time.startSec < chapter.endSec,
    )
    const owner = containing.length
      ? containing.reduce((best, cur) => (cur.chapter.startSec > best.chapter.startSec ? cur : best))
      : overlapping[0]
    chapterBuckets[owner.index].events.push(event)
  }

  return { chapters: chapterBuckets, unchaptered }
}

export type SequenceRowTier = 'scored' | 'connecting'

/** Boards sequence row visual weight — scored elements vs connecting material. */
export function sequenceRowTier(event: ProgramEvent): SequenceRowTier {
  if (event.kind === 'transition') return 'connecting'
  if (event.element) return 'scored'
  if (event.kind === 'theatrical' || event.kind === 'choreo' || event.kind === 'pose') return 'scored'
  return 'connecting'
}

export type { MarkerGlyph } from '../studio/placement'
export { markerGlyphForEvent } from '../studio/placement'

export interface InlineEventNotes {
  studio: Annotation[]
  boards: Annotation[]
}

/** Studio-authored and boards session notes attached to an element. */
export function getInlineEventNotes(doc: ProgramDocument | null, eventId: string): InlineEventNotes {
  const studio: Annotation[] = []
  const boards: Annotation[] = []
  for (const ann of getAnnotationsForEvent(doc, eventId)) {
    if (isBoardsLiveNote(ann)) boards.push(ann)
    else studio.push(ann)
  }
  return { studio, boards }
}

export const RINKSIDE_SEQUENCE_WINDOW_RADIUS = 5

export function findChapterForEvent(
  doc: ProgramDocument | null,
  eventId: string,
): ProgramChapter | null {
  const event = doc?.events.find((e) => e.id === eventId)
  if (!event) return null
  for (const chapter of sortChapters(getProgramChapters(doc))) {
    if (eventInChapter(event, chapter)) return chapter
  }
  return null
}

export function findChapterAtPlayhead(
  doc: ProgramDocument | null,
  timeSec: number,
): ProgramChapter | null {
  for (const chapter of sortChapters(getProgramChapters(doc))) {
    if (timeSec >= chapter.startSec && timeSec < chapter.endSec) return chapter
  }
  return null
}

/** Chapter containing the active element, playhead, or nearest element. */
export function resolveSessionChapter(
  doc: ProgramDocument | null,
  playheadSec: number,
  activeEvent: ProgramEvent | null,
): ProgramChapter | null {
  if (activeEvent) {
    const fromEvent = findChapterForEvent(doc, activeEvent.id)
    if (fromEvent) return fromEvent
  }
  const atPlayhead = findChapterAtPlayhead(doc, playheadSec)
  if (atPlayhead) return atPlayhead
  const events = getSortedEvents(doc)
  if (!events.length) return null
  let nearest = events[0]
  let dist = Math.abs(playheadSec - nearest.time.startSec)
  for (const event of events) {
    const d = Math.abs(playheadSec - event.time.startSec)
    if (d < dist) {
      nearest = event
      dist = d
    }
  }
  return findChapterForEvent(doc, nearest.id)
}

export function resolveSessionFocusEventId(
  doc: ProgramDocument | null,
  playheadSec: number,
  activeEvent: ProgramEvent | null,
  glide: GlideContext | null,
): string | null {
  if (activeEvent) return activeEvent.id
  if (glide) return glide.pastMidpoint ? glide.nextEvent.id : glide.previousEvent.id
  const at = findEventAtPlayhead(doc, playheadSec)
  if (at) return at.id
  const events = getSortedEvents(doc)
  if (!events.length) return null
  let nearest = events[0]
  let dist = Math.abs(playheadSec - nearest.time.startSec)
  for (const event of events) {
    const d = Math.abs(playheadSec - event.time.startSec)
    if (d < dist) {
      nearest = event
      dist = d
    }
  }
  return nearest.id
}

/** Degraded session scope when no chapters exist — current ± radius. */
export function getSequenceWindowEvents(
  doc: ProgramDocument | null,
  centerEventId: string,
  radius = RINKSIDE_SEQUENCE_WINDOW_RADIUS,
): ProgramEvent[] {
  const events = getSortedEvents(doc)
  const index = events.findIndex((e) => e.id === centerEventId)
  if (index < 0) return events.slice(0, radius * 2 + 1)
  return events.slice(Math.max(0, index - radius), Math.min(events.length, index + radius + 1))
}

export interface RinkBoundsMeters {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

function collectEventRinkPoints(event: ProgramEvent): Point[] {
  const pts: Point[] = []
  if (event.entry?.pos) pts.push(event.entry.pos)
  if (event.exit?.pos) pts.push(event.exit.pos)
  if (event.path?.length) pts.push(...event.path)
  if (event.pathCurve?.segments?.length) {
    for (const seg of event.pathCurve.segments) {
      pts.push(seg.p0, seg.p1, seg.p2, seg.p3)
    }
  }
  return pts
}

export function getRinkBoundsForEvents(events: ProgramEvent[]): RinkBoundsMeters | null {
  const points = events.flatMap(collectEventRinkPoints)
  if (!points.length) return null
  let minX = points[0].x
  let maxX = points[0].x
  let minY = points[0].y
  let maxY = points[0].y
  for (const p of points.slice(1)) {
    minX = Math.min(minX, p.x)
    maxX = Math.max(maxX, p.x)
    minY = Math.min(minY, p.y)
    maxY = Math.max(maxY, p.y)
  }
  const pad = 4
  return { minX: minX - pad, maxX: maxX + pad, minY: minY - pad, maxY: maxY + pad }
}

export function getChapterRinkBounds(
  doc: ProgramDocument | null,
  chapter: ProgramChapter,
): RinkBoundsMeters | null {
  const events = getSortedEvents(doc).filter((e) => eventInChapter(e, chapter))
  return getRinkBoundsForEvents(events)
}

export function rinkBoundsToViewBox(bounds: RinkBoundsMeters, svgW: number, svgH: number): string {
  const tl = toSvg(bounds.minX, bounds.maxY, svgW, svgH)
  const br = toSvg(bounds.maxX, bounds.minY, svgW, svgH)
  const x = Math.min(tl.sx, br.sx)
  const y = Math.min(tl.sy, br.sy)
  const w = Math.max(1, Math.abs(br.sx - tl.sx))
  const h = Math.max(1, Math.abs(br.sy - tl.sy))
  return `${x} ${y} ${w} ${h}`
}

/** Snap scrub release to nearest element or chapter start within threshold. */
export function snapTransportSecToBoundaries(
  doc: ProgramDocument | null,
  sec: number,
  options: SnapTransportSecOptions = {},
): number {
  const thresholdSec = options.thresholdSec ?? RINKSIDE_TRANSPORT_SNAP_THRESHOLD_SEC
  const candidates = [
    ...getSortedEvents(doc).map((event) => event.time.startSec),
    ...sortChapters(getProgramChapters(doc)).map((chapter) => chapter.startSec),
  ]
  if (!candidates.length) return sec
  let nearest = candidates[0]
  let nearestDist = Math.abs(sec - nearest)
  for (let i = 1; i < candidates.length; i++) {
    const start = candidates[i]
    const dist = Math.abs(sec - start)
    if (dist < nearestDist) {
      nearest = start
      nearestDist = dist
    }
  }
  return nearestDist <= thresholdSec ? nearest : sec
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

export function isBoardsLiveNote(annotation: Annotation): boolean {
  return (BOARDS_NOTE_ROLES as readonly string[]).includes(annotation.role)
}

/** Session notes captured at the boards (append order preserved). */
export function getBoardsLiveNotes(doc: ProgramDocument | null): Annotation[] {
  return getProgramAnnotations(doc).filter(isBoardsLiveNote)
}

export function boardsNoteKind(annotation: Annotation): BoardsNoteKind | null {
  if (annotation.role === BOARDS_NOTE_ROLE_GENERAL) return 'general'
  if (annotation.role === BOARDS_NOTE_ROLE_TIMED) return 'timestamped'
  return null
}

/** Display label for a boards note row (timecode prefix when timestamped). */
export function formatBoardsNoteLabel(
  annotation: Annotation,
  formatTime: (sec: number) => string,
): string {
  const kind = boardsNoteKind(annotation)
  if (kind === 'timestamped' && annotation.anchor.atSec != null) {
    return `${formatTime(annotation.anchor.atSec)} — ${annotation.body}`
  }
  return annotation.body
}

export function boardsNoteEventLabel(
  doc: ProgramDocument | null,
  annotation: Annotation,
): string | null {
  const eventId = annotation.anchor.eventId
  if (!eventId || !doc) return null
  const event = doc.events.find((e) => e.id === eventId)
  if (!event) return null
  return programEventLabel(event)
}

/**
 * Plain-text digest of a Rinkside boards session, for the OS share sheet / clipboard.
 * Deliberately text, not a structured re-importable file — boards notes are already
 * unstructured quick jottings (no role/carriage/quality tagging like full coach
 * Annotations), so flattening to text loses little. Getting a note from phone-Rinkside to a
 * different Studio machine has no shared storage to rely on (see appendAnnotationToWorkspace's
 * doc comment) — this is the explicit, manual handoff for that gap, same idiom as the rest of
 * the product's file-based handoffs.
 */
export function formatBoardsNotesForShare(
  doc: ProgramDocument | null,
  formatTime: (sec: number) => string,
): string {
  const notes = getBoardsLiveNotes(doc)
  if (!notes.length) return ''
  const title = doc?.meta?.title?.trim() || 'Program'
  const lines = notes.map((note) => {
    const label = formatBoardsNoteLabel(note, formatTime)
    const eventLabel = boardsNoteEventLabel(doc, note)
    return eventLabel ? `${label} (${eventLabel})` : label
  })
  return [`Rinkside session notes — ${title}`, '', ...lines].join('\n')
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
