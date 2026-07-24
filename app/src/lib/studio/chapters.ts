/** Program chapters — coach-defined time segments for focused editing. */

import type { ProgramChapter, ProgramEvent } from '../types'
import { eventDurationSec } from './durationDefaults'

export const CHAPTER_MIN_DURATION_SEC = 3

export function resolveChapterLabel(chapters: ProgramChapter[], label?: string): string {
  const trimmed = label?.trim()
  if (trimmed) return trimmed
  return `Chapter ${chapters.length + 1}`
}

export function nextChapterId(chapters: ProgramChapter[]): string {
  const used = new Set(chapters.map((c) => c.id))
  let n = chapters.length + 1
  while (used.has(`ch${n}`)) n++
  return `ch${n}`
}

export function eventEndSec(event: ProgramEvent): number {
  return event.time.startSec + eventDurationSec(event)
}

/** Event overlaps chapter when any part of its clip falls inside [start, end). */
export function eventInChapter(event: ProgramEvent, chapter: ProgramChapter): boolean {
  const start = event.time.startSec
  const end = eventEndSec(event)
  return start < chapter.endSec && end > chapter.startSec
}

export function filterEventsByChapter(
  events: ProgramEvent[],
  chapter: ProgramChapter | null | undefined,
): ProgramEvent[] {
  if (!chapter) return events
  return events.filter((e) => eventInChapter(e, chapter))
}

export function findChapter(chapters: ProgramChapter[] | undefined, id: string | null): ProgramChapter | null {
  if (!id || !chapters?.length) return null
  return chapters.find((c) => c.id === id) ?? null
}

export function defaultChapterEnd(
  chapters: ProgramChapter[],
  startSec: number,
  durationSec: number,
  spanSec = 40,
): number {
  const sorted = [...chapters].sort((a, b) => a.startSec - b.startSec)
  const next = sorted.find((c) => c.startSec > startSec + CHAPTER_MIN_DURATION_SEC)
  const cap = next ? next.startSec : durationSec
  return Math.min(Math.max(startSec + CHAPTER_MIN_DURATION_SEC, startSec + spanSec), cap, durationSec)
}

export function clampChapter(chapter: ProgramChapter, durationSec: number): ProgramChapter {
  let start = Math.max(0, Math.min(chapter.startSec, durationSec - CHAPTER_MIN_DURATION_SEC))
  let end = Math.max(start + CHAPTER_MIN_DURATION_SEC, Math.min(chapter.endSec, durationSec))
  return { ...chapter, startSec: start, endSec: end }
}

export function sortChapters(chapters: ProgramChapter[]): ProgramChapter[] {
  return [...chapters].sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id))
}

/** Minimum chapter count before rink marker rings use the progress ladder. */
export const CHAPTER_MARKER_COLORS_MIN_COUNT = 2

/**
 * Primary chapter index for an event's rink marker ring.
 * Overlap at event start → later chapter (latest startSec). Gaps → nearest preceding chapter.
 * Returns null when fewer than two chapters exist.
 */
export function resolveEventChapterIndex(
  event: ProgramEvent,
  chapters: ProgramChapter[] | undefined,
): number | null {
  const sorted = sortChapters(chapters ?? [])
  if (sorted.length < CHAPTER_MARKER_COLORS_MIN_COUNT) return null

  const t = event.time.startSec

  const containing = sorted.filter((chapter) => t >= chapter.startSec && t < chapter.endSec)
  if (containing.length > 0) {
    const chosen = containing.reduce((best, chapter) =>
      chapter.startSec > best.startSec ? chapter : best,
    )
    return sorted.findIndex((chapter) => chapter.id === chosen.id)
  }

  let precedingIdx = -1
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].startSec <= t) precedingIdx = i
  }
  if (precedingIdx >= 0) return precedingIdx

  return 0
}
