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
  getBoardsLiveNotes,
  isBoardsLiveNote,
} from '../src/lib/document/read'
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
    appendBoardsNote({ kind: 'general', body: '   ' })
  } catch (err) {
    threw = err instanceof BoardsNoteError
  }
  check('empty body rejected', threw)

  const generalId = appendBoardsNote({ kind: 'general', body: 'Bring water bottles' })
  const timedId = appendBoardsNote({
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

  if (failed) {
    console.error(`[ERROR]: ${failed} rinkside boards-notes test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: rinkside boards-notes tests passed')
}

void main()
