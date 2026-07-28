/**
 * Library demo row — empty / first-visit sample injection.
 * Run: npx vite-node scripts/library-demo-test.ts
 */

import {
  buildLibraryDemoRow,
  dismissLibraryDemo,
  injectLibraryDemoRow,
  LIBRARY_DEMO_DOCUMENT_ID,
  markLibraryIntroSeen,
  shouldInjectLibraryDemoRow,
  _resetLibraryDemoPrefsForTests,
} from '../src/lib/document/library/libraryDemo'
import type { LibraryProgramRef } from '../src/lib/document/library/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const coachRow: LibraryProgramRef = {
  documentId: 'coach-1',
  displayName: 'mine.edges',
  lastOpenedAt: 100,
  source: 'vault',
}

_resetLibraryDemoPrefsForTests()

check('demo row is flagged', buildLibraryDemoRow().isDemoSample === true)
check('empty library injects demo', shouldInjectLibraryDemoRow(0))
check('inject adds demo row', injectLibraryDemoRow([]).length === 1)
check('inject strips duplicate demo', injectLibraryDemoRow([buildLibraryDemoRow(), coachRow]).length === 2)

dismissLibraryDemo()
check('dismiss hides demo', !shouldInjectLibraryDemoRow(0))

_resetLibraryDemoPrefsForTests()
markLibraryIntroSeen()
check('intro seen hides demo when programs exist', !shouldInjectLibraryDemoRow(3))
check('intro seen still allows empty inject', shouldInjectLibraryDemoRow(0))

check('demo document id stable', buildLibraryDemoRow().documentId === LIBRARY_DEMO_DOCUMENT_ID)

if (failed) {
  console.error(`[ERROR]: ${failed} library-demo test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-demo-test passed')
