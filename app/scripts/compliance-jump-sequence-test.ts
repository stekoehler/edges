/**
 * Jump sequence axel position rules.
 * Run: npx vite-node scripts/compliance-jump-sequence-test.ts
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

const PROFILE_ID = 'isu.singles.2026-27.basic-novice.ladies.fs'
const profile = loadRequirementsProfile(PROFILE_ID)

function el(id: string, code: string, type: 'jump' | 'jump_sequence' | 'jump_combo', start: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: 3 },
    element: { code, type },
  }
}

function doc(seqCode: string): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'free',
    music: { durationSec: 150 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events: [
      el('j1', '2A', 'jump', 10),
      el('j2', '2Lz', 'jump', 20),
      el('j3', '2F', 'jump', 30),
      el('c1', '2Lo+2T', 'jump_combo', 40),
      el('s1', seqCode, 'jump_sequence', 50),
      el('sp1', 'CCoSp2', 'spin', 60),
      el('sp2', 'SSp2', 'spin', 70),
      el('sq', 'StSq1', 'step_sequence', 80),
    ],
  }
}

assert(
  checkCompliance(doc('2Lz+2A+SEQ'), profile).some(
    (f) => f.status === 'PASS' && f.message.includes('Jump sequence'),
  ),
  'axel in position 2 passes',
)

assert(
  checkCompliance(doc('2A+2Lz+SEQ'), profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('axel must be'),
  ),
  'axel in position 1 fails',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} jump sequence test(s) failed`)
  process.exit(1)
}
console.log('[OK]: jump sequence tests passed')
