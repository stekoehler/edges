import { expandedJumpKeys } from '../src/lib/studio/jumpRoster'
import { candidatesForSlot, isKnownRosterCode } from '../src/lib/studio/rosterCandidates'
import { hasSpinCapability, impliedSpinCodes } from '../src/lib/studio/spinRoster'
import { impliedStepCodes, isStepCodeKnown } from '../src/lib/studio/stepRoster'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { RosterEntry } from '../src/lib/types-athlete'
import type { ProgramEvent } from '../src/lib/types'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const jumps: RosterEntry[] = [{ code: '3Lz', successRate: 0.7, enabled: true }]
const keys = expandedJumpKeys(jumps)
assert('3Lz implies 1Lz', keys.has('1Lz'))
assert('3Lz implies 2Lz', keys.has('2Lz'))
assert('3Lz does not imply 3F', !keys.has('3F'))

const spins: RosterEntry[] = [{ code: 'FCCoSp4', successRate: 0.6, enabled: true }]
assert('FCCoSp4 implies CoSp2', hasSpinCapability(spins, { type: 'CoSp', level: '2' }))
assert('FCCoSp4 implies flying combo', hasSpinCapability(spins, { type: 'CoSp', level: '4', flyIn: true, changeFoot: true }))
assert('FCCoSp4 does not imply LSp', !hasSpinCapability(spins, { type: 'LSp', level: '2' }))
const impliedSpins = impliedSpinCodes(spins)
assert('implied set includes FCCoSp1', impliedSpins.has('FCCoSp1'))
// Same "fewer required modifiers" rule hasSpinCapability already applies (line 26 above) must
// hold for the implied-code SET too, not just the boolean capability check — a stored FCCoSp4
// implies plain/single-modifier CoSp as well, not only the exact FC-prefixed codes.
assert('implied set includes plain CoSp2 (fewer modifiers)', impliedSpins.has('CoSp2'))
assert('implied set includes FCoSp2 (flyIn only)', impliedSpins.has('FCoSp2'))
assert('implied set includes CCoSp2 (changeFoot only)', impliedSpins.has('CCoSp2'))

const flySpin: RosterEntry[] = [{ code: 'FSSp2', successRate: 0.75, enabled: true }]
const flyImplied = impliedSpinCodes(flySpin)
assert('FSSp2 implies FSSp1', flyImplied.has('FSSp1'))
assert('FSSp2 does not imply FSSp4', !flyImplied.has('FSSp4'))
assert('FSSp2 implies plain SSp2 (fewer modifiers)', flyImplied.has('SSp2'))
assert('FSSp2 does not imply a changeFoot variant it never had', !flyImplied.has('CSSp2'))
assert('FSSp2 does not imply the combined FC variant it never had', !flyImplied.has('FCSSp2'))
assert('FSSp4 not known from FSSp2 roster', !isKnownRosterCode(
  normalizeAthleteProfile({
    athleteId: 'spin-test',
    label: 'Spin test',
    discipline: 'singles',
    ageGroup: 'junior',
    gender: 'F',
    roster: { jumps: [], spins: flySpin, steps: [] },
  }),
  'FSSp4',
  'spin',
))

const spinSlotEvent: ProgramEvent = {
  id: 'sp1',
  kind: 'element',
  label: 'FSSp2',
  time: { startSec: 40, durationSec: 3 },
  element: { code: 'FSSp2', type: 'spin' },
}
const spinProfile = normalizeAthleteProfile({
  athleteId: 'spin-test',
  label: 'Spin test',
  discipline: 'singles',
  ageGroup: 'junior',
  gender: 'F',
  roster: { jumps: [], spins: flySpin, steps: [] },
})
const spinCandidates = candidatesForSlot(spinProfile, spinSlotEvent)
assert('spin candidates exclude FSSp4', !spinCandidates.includes('FSSp4'))
assert('spin candidates include FSSp2', spinCandidates.includes('FSSp2'))

const steps: RosterEntry[] = [{ code: 'StSq3', successRate: 0.8, enabled: true }]
assert('StSq3 implies StSq1', isStepCodeKnown('StSq1', steps))
assert('StSq3 implies StSq2', isStepCodeKnown('StSq2', steps))
assert('StSq3 does not imply ChSq3', !isStepCodeKnown('ChSq3', steps))
assert('turn exact only', isStepCodeKnown('Br', [{ code: 'Br', successRate: 0.5, enabled: true }]))
assert('turn not implied', !isStepCodeKnown('Br', steps))
const impliedSteps = impliedStepCodes(steps)
assert('implied steps StSq2', impliedSteps.has('StSq2'))

if (failed) {
  console.error(`[ERROR]: ${failed} roster inference test(s) failed`)
  process.exit(1)
}

console.log('[OK]: roster inference tests passed')
