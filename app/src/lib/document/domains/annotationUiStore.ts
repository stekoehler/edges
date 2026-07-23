/** Note create dialog UI state (draft-first; mirrors chapterUiStore). */

import { get, writable } from 'svelte/store'

import {
  ANNOTATION_MIN_DURATION_SEC,
  defaultAnnotationEnd,
} from '../../studio/annotations'
import { eventEndSec } from '../../studio/chapters'
import type { Point } from '../../types'
import { program } from '../core'
import { registerUiReset } from '../resetRegistry'
import { addAnnotation } from './annotationStore'
import { currentTime } from './transportStore'

export const annotationCreateDialog = writable<{
  clientX: number
  clientY: number
  startSec: number
  endSec: number
  body: string
  eventId?: string
  pos?: Point
  linkedLabel?: string
} | null>(null)

export function openNoteCreateDialog(anchor: {
  clientX: number
  clientY: number
  startSec?: number
  endSec?: number
  eventId?: string
  pos?: Point
  linkedLabel?: string
}) {
  const doc = get(program)
  if (!doc) return
  const durationSec = doc.music.durationSec ?? 0
  let startSec = anchor.startSec ?? get(currentTime)
  let endSec = anchor.endSec
  if (endSec == null) {
    if (anchor.eventId) {
      const ev = doc.events.find((e) => e.id === anchor.eventId)
      endSec = ev ? eventEndSec(ev) : defaultAnnotationEnd(startSec, durationSec)
      if (ev) startSec = ev.time.startSec
    } else {
      endSec = defaultAnnotationEnd(startSec, durationSec)
    }
  }
  annotationCreateDialog.set({
    clientX: anchor.clientX,
    clientY: anchor.clientY,
    startSec,
    endSec,
    body: '',
    eventId: anchor.eventId,
    pos: anchor.pos,
    linkedLabel: anchor.linkedLabel,
  })
}

export function closeNoteCreateDialog() {
  annotationCreateDialog.set(null)
}

export function commitNoteCreateDialog(draft: {
  startSec: number
  endSec: number
  body: string
  eventId?: string
  pos?: Point
}) {
  addAnnotation({
    atSec: draft.startSec,
    endSec: draft.endSec,
    body: draft.body,
    eventId: draft.eventId,
    pos: draft.pos,
  })
  closeNoteCreateDialog()
}

registerUiReset(() => {
  annotationCreateDialog.set(null)
})
