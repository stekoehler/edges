/**
 * Rinkside RS-5 — boards live-notes seam + read helpers.
 * Run: npx vite-node scripts/rinkside-boards-notes-test.ts
 */

import { get } from 'svelte/store'
import {
  appendBoardsNote,
  BoardsNoteError,
} from '../src/lib/document/domains/boardsNotesControl'
import { setPackage } from '../src/lib/document/core'
import {
  BOARDS_NOTE_ROLE_GENERAL,
  BOARDS_NOTE_ROLE_TIMED,
  formatBoardsNotesForShare,
  getBoardsLiveNotes,
  isBoardsLiveNote,
} from '../src/lib/document/read'
import { loadWorkspaceSnapshot } from '../src/lib/document/storage/recoveryCache'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const base: ProgramDocument = {
    ...createBlankProgram({ title: 'Boards notes test' }),
    events: [
      {
        id: 'e1',
        kind: 'element',
        label: '3Lz',
        time: { startSec: 10, durationSec: 4 },
        element: { type: 'jump_solo', code: '3Lz' },
      },
    ],
  }
  setPackage(await workspaceLoadedPackage(base), { checkpointLabel: false })

  check('starts empty', getBoardsLiveNotes(get(program)).length === 0)

  let threw = false
  try {
    await appendBoardsNote({ kind: 'general', body: '   ' })
  } catch (err) {
    threw = err instanceof BoardsNoteError
  }
  check('empty body rejected', threw)

  const generalId = await appendBoardsNote({ kind: 'general', body: 'Bring water bottles' })
  const timedId = await appendBoardsNote({
    kind: 'timestamped',
    body: 'Entry felt tight',
    atSec: 12.5,
    eventId: 'e1',
  })

  const live = getBoardsLiveNotes(get(program))
  check('two live notes', live.length === 2)
  check('general role', live.find((n) => n.id === generalId)?.role === BOARDS_NOTE_ROLE_GENERAL)
  check('timed role', live.find((n) => n.id === timedId)?.role === BOARDS_NOTE_ROLE_TIMED)
  check(
    'timed anchor',
    live.find((n) => n.id === timedId)?.anchor.atSec === 12.5 &&
      live.find((n) => n.id === timedId)?.anchor.eventId === 'e1',
  )
  check('general has no atSec', live.find((n) => n.id === generalId)?.anchor.atSec === undefined)
  check('isBoardsLiveNote', isBoardsLiveNote(live[0]!))

  // RS-6 — durable write. Read straight from the IndexedDB workspace row, not the in-memory
  // store, so this actually proves the note survives a reload rather than just living in memory.
  const documentId = get(program)?.documentId
  const snapshot = documentId ? await loadWorkspaceSnapshot(documentId) : null
  const persistedNotes = getBoardsLiveNotes(snapshot?.program ?? null)
  check('persisted to workspace snapshot', persistedNotes.length === 2)
  check(
    'persisted note bodies match',
    persistedNotes.some((n) => n.body === 'Bring water bottles') &&
      persistedNotes.some((n) => n.body === 'Entry felt tight'),
  )

  // Share-notes export (RS-6 follow-up) — plain-text digest for the OS share sheet/clipboard.
  const shareText = formatBoardsNotesForShare(get(program), (sec) => `${sec}s`)
  check('share text has title', shareText.includes('Boards notes test'))
  check('share text has general note', shareText.includes('Bring water bottles'))
  check(
    'share text has timed note with time + event label',
    shareText.includes('12.5s — Entry felt tight (3Lz)'),
  )
  check('empty doc produces empty string', formatBoardsNotesForShare(null, (sec) => `${sec}s`) === '')

  if (failed) {
    console.error(`[ERROR]: ${failed} rinkside boards-notes test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: rinkside boards-notes tests passed')
}

void main()
