/** Chapter filter UI + chapter CRUD on the program document. */

import { derived, get, writable } from 'svelte/store'

import {
  clampChapter,
  defaultChapterEnd,
  findChapter,
  nextChapterId,
  resolveChapterLabel,
  sortChapters,
} from '../../studio/chapters'
import type { ProgramChapter } from '../../types'
import { program, updateProgram } from '../core'
import { registerUiReset } from '../resetRegistry'
import { currentTime } from './transportStore'

/** Active chapter filter — null shows the full program. */
export const activeChapterId = writable<string | null>(null)

export const activeChapter = derived(
  [program, activeChapterId],
  ([$program, $id]) => findChapter($program?.chapters, $id),
)

export function setActiveChapter(id: string | null) {
  activeChapterId.set(id)
}

export function toggleActiveChapter(id: string) {
  activeChapterId.update((cur) => (cur === id ? null : id))
}

export function clearChapterFilter() {
  activeChapterId.set(null)
}

export const chapterCreateDialog = writable<{
  clientX: number
  clientY: number
  startSec: number
  endSec: number
  defaultLabel: string
} | null>(null)

export function openChapterCreateDialog(anchor: { clientX: number; clientY: number }) {
  const doc = get(program)
  if (!doc) return
  const chapters = doc.chapters ?? []
  const startSec = get(currentTime)
  chapterCreateDialog.set({
    clientX: anchor.clientX,
    clientY: anchor.clientY,
    startSec,
    endSec: defaultChapterEnd(chapters, startSec, doc.music.durationSec),
    defaultLabel: resolveChapterLabel(chapters),
  })
}

export function closeChapterCreateDialog() {
  chapterCreateDialog.set(null)
}

export function addChapter(opts?: { label?: string; startSec?: number; endSec?: number }) {
  const doc = get(program)
  if (!doc) return
  const chapters = doc.chapters ?? []
  const startSec = opts?.startSec ?? get(currentTime)
  const endSec =
    opts?.endSec ?? defaultChapterEnd(chapters, startSec, doc.music.durationSec)
  const chapter = clampChapter(
    {
      id: nextChapterId(chapters),
      label: resolveChapterLabel(chapters, opts?.label),
      startSec,
      endSec,
    },
    doc.music.durationSec,
  )
  updateProgram((d) => ({
    ...d,
    chapters: sortChapters([...chapters, chapter]),
  }))
  activeChapterId.set(chapter.id)
  closeChapterCreateDialog()
}

export function updateChapter(
  id: string,
  patch: Partial<ProgramChapter>,
  options?: { recordHistory?: boolean },
) {
  updateProgram((doc) => {
    const chapters = doc.chapters ?? []
    const current = chapters.find((c) => c.id === id)
    if (!current) return doc
    const merged = { ...current, ...patch }
    const clamped = clampChapter(merged, doc.music.durationSec)
    return {
      ...doc,
      chapters: sortChapters(chapters.map((c) => (c.id === id ? clamped : c))),
    }
  }, options)
}

export function deleteChapter(id: string) {
  updateProgram((doc) => ({
    ...doc,
    chapters: (doc.chapters ?? []).filter((c) => c.id !== id),
  }))
  if (get(activeChapterId) === id) activeChapterId.set(null)
}

export function renameChapter(id: string, label: string) {
  const trimmed = label.trim()
  if (!trimmed) return
  updateChapter(id, { label: trimmed })
}

registerUiReset(() => {
  activeChapterId.set(null)
  chapterCreateDialog.set(null)
})
