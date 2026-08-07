/**
 * Handing a received program from /open into Studio.
 * Run: npx vite-node scripts/receive-incoming-handoff-test.ts
 *
 * The load-bearing property is that collection is **once-only**. If a drain left the record behind,
 * a reload would re-open a program the coach already dealt with — dismissed, kept, or replaced.
 */

import {
  _setTestIncomingProgram,
  stashIncomingProgram,
  takeIncomingProgram,
} from '../src/lib/document/storage/incomingProgram'
import { documentStorage } from '../src/lib/document/storage/browser'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const BYTES = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 9, 8, 7])

async function main() {
  // --- Real IndexedDB round trip ---------------------------------------------------------------
  await stashIncomingProgram(BYTES, 'anna-sp.edges')

  const first = await takeIncomingProgram()
  check('stashed program is collected', first != null)
  check('filename survives the handoff', first?.name === 'anna-sp.edges')
  check(
    'bytes survive the handoff',
    Boolean(first) && first!.bytes.length === BYTES.length && first!.bytes.every((b, i) => b === BYTES[i]),
  )

  const second = await takeIncomingProgram()
  check('collection is once-only — a reload does not re-open it', second === null)

  // --- Exposed on the seam ----------------------------------------------------------------------
  check('seam exposes stashIncomingProgram', typeof documentStorage.stashIncomingProgram === 'function')
  check('seam exposes takeIncomingProgram', typeof documentStorage.takeIncomingProgram === 'function')

  await documentStorage.stashIncomingProgram(BYTES, 'via-seam.edges')
  const viaSeam = await documentStorage.takeIncomingProgram()
  check('seam round-trips', viaSeam?.name === 'via-seam.edges')

  // --- Stale records are dropped, not opened ----------------------------------------------------
  _setTestIncomingProgram({
    bytes: BYTES,
    name: 'ancient.edges',
    stashedAt: Date.now() - 25 * 60 * 60 * 1000,
  })
  check('a program stashed long ago is not opened', (await takeIncomingProgram()) === null)

  _setTestIncomingProgram({ bytes: BYTES, name: 'fresh.edges', stashedAt: Date.now() })
  check('a fresh one still is', (await takeIncomingProgram())?.name === 'fresh.edges')

  _setTestIncomingProgram(undefined)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: receive-incoming-handoff-test passed')
}

void main()
