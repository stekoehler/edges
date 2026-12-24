/** Rinkside boards live-notes — append-only mutation seam (RS-5, durable write RS-6). */

import { get } from 'svelte/store'

import { randomId } from '../../crypto/randomId'
import type { Annotation } from '../../types'
import { program, updateProgram } from '../core'
import { appendAnnotationToWorkspace } from '../storage/recoveryCache'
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

/**
 * Adds the note to the open document immediately (so it shows in the session list right
 * away), then persists it to this device's IndexedDB durably. If the durable write fails,
 * the note stays visible in-session but the caller is told — a coach mid-session shouldn't
 * lose sight of what they just wrote, but shouldn't be told it's saved when it isn't either.
 */
export async function appendBoardsNote(opts: {
  kind: BoardsNoteKind
  body: string
  atSec?: number
  eventId?: string
}): Promise<string> {
  const trimmed = opts.body.trim()
  if (!trimmed) throw new BoardsNoteError('Note cannot be empty')

  const openDoc = get(program)
  if (!openDoc?.documentId) throw new BoardsNoteError('No program is open')

  // Random, not numbered: Studio may be adding notes to its own copy of this program right now.
  const newId = `note-${randomId()}`
  const role = opts.kind === 'general' ? BOARDS_NOTE_ROLE_GENERAL : BOARDS_NOTE_ROLE_TIMED
  const anchor: Annotation['anchor'] = {}
  if (opts.kind === 'timestamped') {
    anchor.atSec = opts.atSec ?? 0
    if (opts.eventId) anchor.eventId = opts.eventId
  }
  const ann: Annotation = { id: newId, role, body: trimmed, anchor }

  updateProgram(
    (doc) => ({ ...doc, annotations: [...(doc.annotations ?? []), ann] }),
    { recordHistory: true },
  )

  try {
    await appendAnnotationToWorkspace(openDoc.documentId, ann, openDoc)
  } catch (err) {
    console.error('[ERROR]: boards note added but not durably saved', err)
    throw new BoardsNoteError('Note added, but not saved — it may be lost if you close this tab.')
  }

  return newId
}
