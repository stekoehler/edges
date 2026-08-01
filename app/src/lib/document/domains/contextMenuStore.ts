/** Right-click context menus (rink, chapter, annotation). */

import { writable } from 'svelte/store'

import type { Point } from '../../types'
import { registerUiReset } from '../resetRegistry'
import { selectedAnnotationId, selectedId } from './selectionStore'

export type RinkMenuState = {
  clientX: number
  clientY: number
  rinkPos: Point
  targetEventId?: string | null
  /** When opened from a timeline path clip — shown in menu header. */
  pathLegLabel?: string
}

export type ChapterMenuState = {
  clientX: number
  clientY: number
  chapterId: string
}

export type AnnotationMenuState = {
  clientX: number
  clientY: number
  annotationId: string
}

/** Right-click menu anchor on the rink (viewport coords + rink meters). */
export const rinkMenu = writable<RinkMenuState | null>(null)

/** Rink position the paste/context menu was opened at — lives here, not clipboardStore,
 * since it's set by opening the menu, not by anything clipboard-specific (breaks the
 * contextMenuStore <-> clipboardStore <-> placementStore import cycle, P2-1). */
export const pasteRinkAnchor = writable<Point>({ x: 0, y: 0 })

/** Right-click menu for timeline chapters. */
export const chapterMenu = writable<ChapterMenuState | null>(null)

/** Right-click menu for coach annotations (Notes track). */
export const annotationMenu = writable<AnnotationMenuState | null>(null)

export function closeContextMenus() {
  rinkMenu.set(null)
  chapterMenu.set(null)
  annotationMenu.set(null)
}

export function openElementMenu(opts: RinkMenuState) {
  chapterMenu.set(null)
  annotationMenu.set(null)
  pasteRinkAnchor.set(opts.rinkPos)
  if (opts.targetEventId) selectedId.set(opts.targetEventId)
  rinkMenu.set(opts)
}

export function openChapterMenu(opts: ChapterMenuState) {
  rinkMenu.set(null)
  annotationMenu.set(null)
  chapterMenu.set(opts)
}

export function openAnnotationMenu(opts: AnnotationMenuState) {
  rinkMenu.set(null)
  chapterMenu.set(null)
  selectedId.set(null)
  selectedAnnotationId.set(opts.annotationId)
  annotationMenu.set(opts)
}

registerUiReset(closeContextMenus)
