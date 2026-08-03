/**
 * Jump repeat caps across novice tiers.
 * Run: npx vite-node scripts/compliance-jump-repeat-caps-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance } from '../src/lib/engine/compliance'
import { evaluateJumpRepeatCaps } from '../src/lib/engine/compliance/jumpRepeatCaps'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

function el(id: string, code: string, type: 'jump' | 'jump_combo', start: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, durationSec: 3 },
    element: { code, type },
  }
}

function advFsDoc(jumps: { code: string; type: 'jump' | 'jump_combo' }[]): ProgramDocument {
  const PROFILE_ID = 'isu.singles.2026-27.advanced-novice.ladies.fs'
  const events: ProgramEvent[] = jumps.map((j, i) => el(`j${i}`, j.code, j.type, 10 + i * 10))
  events.push(el('sp1', 'FCCoSp3', 'spin', 100))
  events.push(el('sp2', 'CCoSp3', 'spin', 110))
  events.push(el('ch', 'ChSq1', 'choreo_sequence', 120))
  return {
    formatVersion: '0.4',
    segment: 'free',
    music: { durationSec: 180 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events,
  }
}

const advProfile = loadRequirementsProfile('isu.singles.2026-27.advanced-novice.ladies.fs')

const tripleTypeRepeat = advFsDoc([
  { code: '2A', type: 'jump' },
  { code: '3Lz', type: 'jump' },
  { code: '3Lz', type: 'jump' },
  { code: '3Lz+2T', type: 'jump_combo' },
  { code: '2Lo+2T', type: 'jump_combo' },
])

assert(
  checkCompliance(tripleTypeRepeat, advProfile).some(
    (f) => f.status === 'FAIL' && f.message.includes('Jump type Lz'),
  ),
  'advanced FS Lz type 3x fails',
)

// tripleRepeatInMulti (cap 2 on this profile): two DIFFERENT triples each repeated once inside
// a combo (3Lz solo + 3Lz combo-leg, 3F solo + 3F combo-leg) is exactly 2 repeated legs — legal,
// at the cap. Each triple's solo/multi pair must be counted once, not once per counting pass.
const tripleRepeatAtCap = advFsDoc([
  { code: '2A', type: 'jump' },
  { code: '3Lz', type: 'jump' },
  { code: '3F', type: 'jump' },
  { code: '3Lz+2T', type: 'jump_combo' },
  { code: '3F+2T', type: 'jump_combo' },
])
const repeatCapsFindings = evaluateJumpRepeatCaps(tripleRepeatAtCap, advProfile!)
assert(
  !repeatCapsFindings.some((f) => f.status === 'FAIL' && f.message.includes('Triple repeat in combo')),
  'exactly 2 repeated triple legs (the legal cap) must not fail tripleRepeatInMulti',
)

const basicProfile = loadRequirementsProfile('isu.singles.2026-27.basic-novice.ladies.fs')
assert(basicProfile != null, 'load basic profile')

const basicOk: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'free',
  music: { durationSec: 150 },
  ruleset: { id: 'isu.singles.2026-27.basic-novice.ladies.fs', mode: 'manual' },
  events: [
    el('j0', '2A', 'jump', 10),
    el('j1', '2Lz', 'jump', 20),
    el('j2', '2Lz', 'jump', 30),
    el('c1', '2Lo+2T', 'jump_combo', 50),
    el('c2', '2S+2F', 'jump_combo', 60),
    el('sp1', 'CCoSp2', 'spin', 70),
    el('sp2', 'SSp2', 'spin', 80),
    el('sq', 'StSq1', 'step_sequence', 90),
  ],
}

assert(
  checkCompliance(basicOk, basicProfile).some(
    (f) => f.status === 'PASS' && f.message.includes('basic novice repeat'),
  ),
  'basic double repeat once passes',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} jump repeat caps test(s) failed`)
  process.exit(1)
}
console.log('[OK]: jump repeat caps tests passed')
