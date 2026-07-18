import { expandedJumpKeys } from '../src/lib/studio/jumpRoster'
import { hasSpinCapability, impliedSpinCodes } from '../src/lib/studio/spinRoster'
import { impliedStepCodes, isStepCodeKnown } from '../src/lib/studio/stepRoster'
import type { RosterEntry } from '../src/lib/types-athlete'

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
