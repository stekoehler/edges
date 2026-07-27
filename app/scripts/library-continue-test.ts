/** Library Continue row — newest recovery session (last worked on). */

import { pickContinueSession } from '../src/lib/document/library/libraryContinue'
import type { LibraryProgramRef } from '../src/lib/document/library/types'
import type { RecoveryProgramSummary } from '../src/lib/document/storage/types'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const recovery: RecoveryProgramSummary[] = [
  { documentId: 'b', title: 'Older', savedAt: 100, dirty: false },
  { documentId: 'a', title: 'Nora Program', savedAt: 500, dirty: true },
]

const programs: LibraryProgramRef[] = [
  {
    documentId: 'a',
    displayName: 'nora.edges',
    title: 'Nora Program',
    lastOpenedAt: 400,
    source: 'opened',
  },
]

const session = pickContinueSession(
  [...recovery].sort((x, y) => y.savedAt - x.savedAt),
  programs,
)
check(session?.documentId === 'a', 'picks newest recovery by savedAt')
check(session?.title === 'Nora Program', 'uses recovery title')
check(session?.dirty === true, 'passes dirty flag')

check(
  pickContinueSession(
    [
      { documentId: 'saved', title: 'Synced', savedAt: 900, dirty: false },
      { documentId: 'older', title: 'Older dirty', savedAt: 500, dirty: true },
    ],
    programs,
  )?.documentId === 'saved',
  'newest session wins even when file-synced',
)

check(pickContinueSession([], programs) === null, 'no recovery → no continue')
check(
  pickContinueSession([{ documentId: 'x', savedAt: 1, dirty: false }], programs)?.documentId === 'x',
  'synced session still continues',
)

console.log('[SUCCESS]: library-continue-test passed')
