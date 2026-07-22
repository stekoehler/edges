/**
 * Document read projections — pure helpers.
 * Run: npx vite-node scripts/document-read-test.ts
 */

import {
  getProgramChapters,
  getProgramEvents,
  getProgramTitle,
} from '../src/lib/document/read'
import { createBlankProgram } from '../src/lib/package/programFactory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  const doc = createBlankProgram({ title: 'Read test', durationSec: 120 })
  doc.events = [
    {
      id: 'e1',
      kind: 'element',
      label: '3Lo',
      time: { startSec: 5, durationSec: 1.6 },
      element: { code: '3Lo', type: 'jump' },
    },
  ]
  doc.chapters = [{ id: 'c1', label: 'Intro', startSec: 0, endSec: 30 }]

  check('getProgramEvents', getProgramEvents(doc).length === 1)
  check('getProgramChapters', getProgramChapters(doc).length === 1)
  check('getProgramTitle', getProgramTitle(doc) === 'Read test')
  check('null doc', getProgramEvents(null).length === 0)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: document-read-test passed')
}

main()
