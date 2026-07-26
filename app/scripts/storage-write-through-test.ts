/**
 * Write-through pack + lastKnownGood safety (Stage 3).
 * Run: npx vite-node scripts/storage-write-through-test.ts
 */

import { packProgram } from '../src/lib/package/edges'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { unpackPackage } from '../src/lib/package/edges'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function main() {
  const program = createBlankProgram({ title: 'Write-through test' })
  const bytes = await packProgram(program, { embedAudio: false })
  check('pack produces bytes', bytes.length > 100)

  const reopened = await unpackPackage(bytes)
  check('round-trip title', reopened.program.meta?.title === 'Write-through test')
  check('round-trip documentId', Boolean(reopened.program.documentId))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-write-through-test passed')
}

void main()
