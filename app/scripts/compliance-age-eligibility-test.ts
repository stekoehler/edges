/**
 * Age eligibility vs novice category bounds.
 * Run: npx vite-node scripts/compliance-age-eligibility-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import { evaluateAgeEligibility } from '../src/lib/engine/compliance/ageEligibility'
import type { ProgramDocument } from '../src/lib/types'
import type { AthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const profile = loadRequirementsProfile('isu.singles.2026-27.advanced-novice.ladies.sp')
assert(profile != null, 'load profile')

const doc: ProgramDocument = {
  formatVersion: '0.4',
  segment: 'short',
  music: { durationSec: 140 },
  competition: { gender: 'ladies', season: '2026-27' },
  ruleset: { id: 'isu.singles.2026-27.advanced-novice.ladies.sp', mode: 'manual' },
  events: [],
}

const athlete = (age: number, isuCategory?: string): AthleteProfile => ({
  athleteId: 'a1',
  label: 'Test',
  discipline: 'singles',
  age,
  isuCategory: isuCategory as AthleteProfile['isuCategory'],
  roster: { jumps: [], spins: [], steps: [] },
})

assert(
  evaluateAgeEligibility(doc, profile!, athlete(14)).some(
    (f) => f.status === 'PASS' && f.source === 'athlete',
  ),
  'age 14 passes advanced novice ladies',
)

assert(
  evaluateAgeEligibility(doc, profile!, athlete(17)).some((f) => f.status === 'FAIL'),
  'age 17 fails max',
)

assert(
  evaluateAgeEligibility(doc, profile!, athlete(16)).some((f) => f.status === 'WARN'),
  'age 16 boundary warns',
)

assert(
  evaluateAgeEligibility(doc, profile!, { ...athlete(14), age: undefined }).some(
    (f) => f.status === 'WARN' && f.message.includes('set skater age'),
  ),
  'missing age warns',
)

assert(
  evaluateAgeEligibility(doc, profile!, athlete(14, 'junior')).some(
    (f) => f.status === 'WARN' && f.message.includes('differs from program profile'),
  ),
  'athlete level mismatch warns',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} age eligibility test(s) failed`)
  process.exit(1)
}
console.log('[OK]: age eligibility tests passed')
