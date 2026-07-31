/**
 * StSq turn preset requirements on compiled linked turns.
 * Run: npx vite-node scripts/compliance-stsq-requirements-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance } from '../src/lib/engine/compliance'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const PROFILE_ID = 'isu.singles.2026-27.advanced-novice.ladies.sp'
const profile = loadRequirementsProfile(PROFILE_ID)

function turn(id: string, code: string, ref: string, start: number): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: code,
    time: { startSec: start, durationSec: 2 },
    element: { code, type: 'step_turn' },
    stepSequenceRef: ref,
  }
}

function baseDoc(turns: ProgramEvent[]): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'short',
    music: { durationSec: 140 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events: [
      {
        id: 'sq1',
        kind: 'element',
        time: { startSec: 60, endSec: 70 },
        element: { code: 'StSq2', type: 'step_sequence' },
      },
      ...turns,
    ],
  }
}

const compiled = baseDoc([
  turn('t1', 'Co', 'sq1', 60),
  turn('t2', 'Lo', 'sq1', 62),
])
assert(
  checkCompliance(compiled, profile).some(
    (f) => f.status === 'PASS' && f.message.includes('Forward outside counter'),
  ),
  'compiled Co+Lo passes',
)

const missingLo = baseDoc([turn('t1', 'Co', 'sq1', 60)])
assert(
  checkCompliance(missingLo, profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('Backward outside loop'),
  ),
  'missing Lo fails',
)

const shellOnly = baseDoc([])
assert(
  checkCompliance(shellOnly, profile).some(
    (f) => f.status === 'WARN' && f.message.includes('not compiled'),
  ),
  'empty shell warns',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} StSq requirement test(s) failed`)
  process.exit(1)
}
console.log('[OK]: StSq requirements tests passed')
