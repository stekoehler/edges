/** Coach annotations on the program document (Notes track). */

import { get } from 'svelte/store'

import {
  ANNOTATION_MIN_DURATION_SEC,
  annotationAtSec,
  DEFAULT_ANNOTATION_ROLE,
  nextAnnotationId,
} from '../../studio/annotations'
import type { Annotation, Point } from '../../types'
import { adoptAnnotations, updateProgram } from '../core'
import { onNotesFromOtherTab } from '../storage/recoveryCache'
import { annotationMenu } from './contextMenuStore'
import { selectedAnnotationId, selectedId } from './selectionStore'
import { currentTime } from './transportStore'

// A boards note Rinkside saved while this program is open here: show it, so it reaches the file too.
onNotesFromOtherTab(adoptAnnotations)

export function updateAnnotation(
  id: string,
  patch: Partial<Pick<Annotation, 'role' | 'body' | 'mediaRef'>> & {
    atSec?: number
    endSec?: number
    durationSec?: number
    eventId?: string | null
    pos?: Point | null
  },
  options?: { recordHistory?: boolean },
) {
  updateProgram(
    (doc) => {
      const annotations = doc.annotations ?? []
      const idx = annotations.findIndex((a) => a.id === id)
      if (idx < 0) return doc
      const current = annotations[idx]
      const nextAnchor = { ...current.anchor }
      if (patch.atSec != null) nextAnchor.atSec = patch.atSec
      if (patch.durationSec != null) {
        nextAnchor.durationSec = Math.max(ANNOTATION_MIN_DURATION_SEC, patch.durationSec)
      }
      if (patch.endSec != null) {
        const start = nextAnchor.atSec ?? annotationAtSec(current, doc.events, doc.music.phrases)
        nextAnchor.durationSec = Math.max(ANNOTATION_MIN_DURATION_SEC, patch.endSec - start)
      }
      if (patch.eventId !== undefined) {
        if (patch.eventId) nextAnchor.eventId = patch.eventId
        else delete nextAnchor.eventId
      }
      if (patch.pos !== undefined) {
        if (patch.pos) nextAnchor.pos = patch.pos
        else delete nextAnchor.pos
      }
      const next: Annotation = {
        ...current,
        ...(patch.role != null ? { role: patch.role } : {}),
        ...(patch.body != null ? { body: patch.body } : {}),
        ...(patch.mediaRef != null ? { mediaRef: patch.mediaRef } : {}),
        anchor: nextAnchor,
      }
      const copy = [...annotations]
      copy[idx] = next
      return { ...doc, annotations: copy }
    },
    options,
  )
}

export function addAnnotation(opts?: {
  atSec?: number
  endSec?: number
  eventId?: string
  pos?: Point
  role?: string
  body?: string
}): string {
  let newId = ''
  updateProgram((doc) => {
    const annotations = doc.annotations ?? []
    newId = nextAnnotationId(annotations)
    const atSec = opts?.atSec ?? get(currentTime)
    const anchor: Annotation['anchor'] = { atSec }
    if (opts?.eventId) anchor.eventId = opts.eventId
    if (opts?.pos) anchor.pos = opts.pos
    if (opts?.endSec != null) {
      anchor.durationSec = Math.max(ANNOTATION_MIN_DURATION_SEC, opts.endSec - atSec)
    }
    const ann: Annotation = {
      id: newId,
      role: opts?.role ?? DEFAULT_ANNOTATION_ROLE,
      body: opts?.body ?? '',
      anchor,
    }
    return { ...doc, annotations: [...annotations, ann] }
  })
  selectedId.set(null)
  selectedAnnotationId.set(newId)
  return newId
}

export function deleteAnnotation(id: string) {
  updateProgram((doc) => ({
    ...doc,
    annotations: (doc.annotations ?? []).filter((a) => a.id !== id),
  }))
  if (get(selectedAnnotationId) === id) selectedAnnotationId.set(null)
  annotationMenu.set(null)
}
