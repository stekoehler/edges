/**
 * Sequence compile store — guard rails on compile entry points.
 * Run: npx vite-node scripts/sequence-compile-store-test.ts
 */

import { setPackage } from '../src/lib/document/core'
import {
  compileChoreoSequence,
  compileStepSequence,
  refreshStepSequenceContainer,
} from '../src/lib/document/domains/sequenceCompileStore'
import { workspaceLoadedPackage } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  setPackage(
    await workspaceLoadedPackage(
      createBlankProgram({ title: 'Sequence compile test', durationSec: 180 }),
    ),
    { checkpointLabel: false },
  )

  check('compileStepSequence needs >=2 turns', compileStepSequence(['only-one']) === null)
  check('compileChoreoSequence needs >=2 moves', compileChoreoSequence(['only-one']) === null)

  refreshStepSequenceContainer()
  check('refreshStepSequenceContainer is no-op safe', true)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: sequence-compile-store-test passed')
}

void main()
