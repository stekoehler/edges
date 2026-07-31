/**
 * Novice FS variety jump bonus — scoring + optimizer delta.
 * Run: npx vite-node scripts/variety-bonus-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import {
  collectJumpTypes,
  varietyBonusPoints,
  varietyProgress,
} from '../src/lib/engine/jumpVarietyBonus'
import { scoreProgram } from '../src/lib/engine/programScore'
import { proposeSlotAlternatives } from '../src/lib/engine/optimizerPropose'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'
import type { AthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const PROFILE_ID = 'isu.singles.2026-27.basic-novice.ladies.fs'
const profile = loadRequirementsProfile(PROFILE_ID)
assert(profile != null, `load ${PROFILE_ID}`)
assert(profile?.jumps?.varietyBonus?.points === 2, 'varietyBonus.points on profile')

function jumpEvent(
  id: string,
  code: string,
  type: 'jump' | 'jump_combo' | 'jump_sequence',
  startSec: number,
): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec, endSec: startSec + 3 },
    element: { code, type },
  }
}

function makeDoc(events: ProgramEvent[]): ProgramDocument {
  return {
    formatVersion: '0.4',
    segment: 'free',
    music: { durationSec: 150 },
    ruleset: { id: PROFILE_ID, mode: 'manual' },
    events,
  }
}

const completeFs = makeDoc([
  jumpEvent('j1', '2A', 'jump', 10),
  jumpEvent('j2', '2Lz', 'jump', 20),
  jumpEvent('j3', '2S', 'jump', 30),
  jumpEvent('j4', '2F', 'jump', 40),
  jumpEvent('j5', '2Lo+2T', 'jump_combo', 50),
])

assert(varietyBonusPoints(completeFs, profile) === 2, 'all 6 types earns +2.0')
assert(collectJumpTypes(completeFs).size === 6, 'six distinct types')

const missingLo = makeDoc([
  jumpEvent('j1', '2A', 'jump', 10),
  jumpEvent('j2', '2Lz', 'jump', 20),
  jumpEvent('j3', '2S', 'jump', 30),
  jumpEvent('j4', '2F', 'jump', 40),
  jumpEvent('j5', '2Lz+2T', 'jump_combo', 50),
])
assert(varietyBonusPoints(missingLo, profile) === 0, 'missing Lo earns 0')
const progress = varietyProgress(missingLo, profile)
assert(progress?.missing.includes('Lo'), 'progress lists missing Lo')

const forecast = scoreProgram(completeFs, null, profile)
assert(forecast.bonuses.varietyJump === 2, 'scoreProgram includes variety bonus in TES')

const athlete: AthleteProfile = {
  athleteId: 'test',
  label: 'Test',
  discipline: 'singles',
  provenance: {
    consent: {
      status: 'granted',
      attestation: {
        attestedBy: 'test',
        statement: 'fixture consent',
        timestampUtc: '2026-07-30T00:00:00.000Z',
        append_only: true,
      },
    },
  },
  roster: {
    jumps: [
      { code: '2Lz', enabled: true },
      { code: '2Lo', enabled: true },
      { code: '2T', enabled: true },
    ],
    spins: [],
    steps: [],
  },
}

const swapDoc = makeDoc([
  jumpEvent('j1', '2A', 'jump', 10),
  jumpEvent('j2', '2Lz', 'jump', 20),
  jumpEvent('j3', '2S', 'jump', 30),
  jumpEvent('j4', '2F', 'jump', 40),
  jumpEvent('j5', '2Lz+2T', 'jump_combo', 50),
])

const proposals = proposeSlotAlternatives(swapDoc, athlete, 'j5')
const loProposal = proposals.find((p) => p.code === '2Lo+2T')
assert(loProposal != null, '2Lo+2T proposal exists')
assert(
  (loProposal?.deltaEv ?? 0) >= 1.5,
  `2Lo+2T delta includes +2 variety net of element change (got ${loProposal?.deltaEv})`,
)
assert(
  loProposal?.bonusNote?.includes('Completes variety') === true,
  'bonusNote on variety-completing swap',
)

if (failed > 0) {
  console.error(`[ERROR]: ${failed} variety bonus test(s) failed`)
  process.exit(1)
}
console.log('[OK]: variety bonus tests passed')
