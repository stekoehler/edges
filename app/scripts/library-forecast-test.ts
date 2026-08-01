/**
 * Library forecast overlay — recovery cache uses athlete profile for PCS.
 * Run: npx vite-node scripts/library-forecast-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { buildLibraryStamp } from '../src/lib/package/libraryStamp'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { DEFAULT_COMPETITION_SEASON } from '../src/lib/studio/rulesetResolver'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const program = createBlankProgram({
  category: 'junior',
  gender: 'female',
  segment: 'short',
  season: DEFAULT_COMPETITION_SEASON,
  syncDuration: false,
})
program.meta = { ...program.meta, athleteId: 'pcs-test' }

const athlete = normalizeAthleteProfile(
  JSON.parse(
    readFileSync(resolve(import.meta.dirname, '../../data/fixtures/athlete.example.json'), 'utf-8'),
  ),
)

const withoutProfile = buildLibraryStamp(program, null)
const withProfile = buildLibraryStamp(program, athlete)
// No athlete profile falls back to the program's own compliance category (junior) rather
// than collapsing to zero — an athlete-stripped handoff must not show implausible PCS.
check('PCS falls back to compliance default without athlete profile', (withoutProfile.pcs ?? 0) > 0)
check('PCS is positive with athlete profile', (withProfile.pcs ?? 0) > 0)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-forecast-test passed')
