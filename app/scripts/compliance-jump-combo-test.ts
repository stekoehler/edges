/**
 * Advanced Novice SP jump combination structured rules.
 * Run: npx vite-node scripts/compliance-jump-combo-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { checkCompliance, isCompliant } from '../src/lib/engine/compliance'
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
assert(profile != null, `load ${PROFILE_ID}`)

function el(
  id: string,
  code: string,
  type: ProgramEvent['element'] extends infer E ? (E extends { type?: infer T } ? T : never) : never,
  start: number,
): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec: start, endSec: start + 3 },
    element: { code, type },
  }
}

function spDoc(
  axel: string,
  solo: string,
  combo: string,
  spins: [string, string],
  stsq = 'StSq1',
): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'short',
    music: { durationSec: 140 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events: [
      el('j1', axel, 'jump', 10),
      el('j2', solo, 'jump', 20),
      el('j3', combo, 'jump_combo', 30),
      el('s1', spins[0], 'spin', 40),
      el('s2', spins[1], 'spin', 50),
      el('sq1', stsq, 'step_sequence', 60),
    ],
  }
}

const legal = spDoc('2A', '2Lz', '2Lo+2T', ['LSp3', 'CCoSp3'])
assert(isCompliant(checkCompliance(legal, profile)), 'legal Advanced Novice SP combo passes')

const badSecond = spDoc('2A', '2Lz', '2Lo+2Lo', ['LSp3', 'CCoSp3'])
const badSecondFindings = checkCompliance(badSecond, profile)
assert(
  badSecondFindings.some((f) => f.status === 'FAIL' && f.message.includes('second leg')),
  'wrong second jump fails',
)

const repeatSolo = spDoc('2A', '2Lz', '2Lz+2T', ['LSp3', 'CCoSp3'])
assert(
  checkCompliance(repeatSolo, profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('repeats solo'),
  ),
  'repeat solo b) fails',
)

const eulerCombo = spDoc('2A', '2Lz', '2Eu+2T', ['LSp3', 'CCoSp3'])
assert(
  checkCompliance(eulerCombo, profile).some(
    (f) => f.status === 'FAIL' && f.message.includes('forbidden jump type'),
  ),
  'Euler in combo fails',
)

// Required axel embedded IN the combo itself (no separate solo axel pass) — resolveJumpSlots
// can't resolve `requiredAxel` in that case, but the combo's second leg still illegally repeats
// the *solo* non-axel jump. A missing/unresolved slot must not suppress the check for one that
// did resolve.
const axelEmbeddedRepeatsSolo = spDoc('2T', '3Lz', '2A+2T', ['LSp3', 'CCoSp3'])
const axelEmbeddedFindings = checkCompliance(axelEmbeddedRepeatsSolo, profile)
assert(
  axelEmbeddedFindings.some(
    (f) => f.status === 'FAIL' && f.message.includes('repeats solo non-axel jump'),
  ),
  'combo repeating the solo non-axel jump still fails even when the required axel is embedded in the combo itself',
)
assert(
  !isCompliant(axelEmbeddedFindings),
  'program with axel embedded in combo that illegally repeats the solo non-axel jump is not compliant',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} jump combo test(s) failed`)
  process.exit(1)
}
console.log('[OK]: jump combo tests passed')
