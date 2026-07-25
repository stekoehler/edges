/**
 * Program notes — meta.notes read/write and round-trip via setProgramNotes.
 * Run: npx vite-node scripts/program-notes-test.ts
 */

import { get } from 'svelte/store'
import { setPackage, setProgramNotes } from '../src/lib/document/core'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { program } from '../src/lib/store'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(createBlankProgram({ title: 'Notes test' })),
    { checkpointLabel: false },
  )

  check('starts without notes', get(program)?.meta?.notes === undefined)

  setProgramNotes('  Post-Nationals revision — secure landings first.  ')
  check('setProgramNotes trims', get(program)?.meta?.notes === 'Post-Nationals revision — secure landings first.')

  setProgramNotes('   ')
  check('empty notes omitted', get(program)?.meta?.notes === undefined)

  setProgramNotes('Line one\nLine two')
  check('multiline preserved', get(program)?.meta?.notes === 'Line one\nLine two')

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: program-notes-test passed')
}

void main()
