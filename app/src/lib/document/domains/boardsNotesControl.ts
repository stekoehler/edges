/** Rinkside boards live-notes — append-only mutation seam (RS-5). */

import { nextAnnotationId } from '../../studio/annotations'
import type { Annotation } from '../../types'
import { updateProgram } from '../core'
import {
  BOARDS_NOTE_ROLE_GENERAL,
  BOARDS_NOTE_ROLE_TIMED,
  type BoardsNoteKind,
} from '../read'

export type { BoardsNoteKind }

export class BoardsNoteError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BoardsNoteError'
  }
}

export function appendBoardsNote(opts: {
  kind: BoardsNoteKind
  body: string
  atSec?: number
  eventId?: string
}): string {
  const trimmed = opts.body.trim()
  if (!trimmed) throw new BoardsNoteError('Note cannot be empty')

  let newId = ''
  updateProgram(
    (doc) => {
      const annotations = doc.annotations ?? []
      newId = nextAnnotationId(annotations)
      const role = opts.kind === 'general' ? BOARDS_NOTE_ROLE_GENERAL : BOARDS_NOTE_ROLE_TIMED
      const anchor: Annotation['anchor'] = {}
      if (opts.kind === 'timestamped') {
        anchor.atSec = opts.atSec ?? 0
        if (opts.eventId) anchor.eventId = opts.eventId
      }
      const ann: Annotation = {
        id: newId,
        role,
        body: trimmed,
        anchor,
      }
      return { ...doc, annotations: [...annotations, ann] }
    },
    { recordHistory: true },
  )
  return newId
}
