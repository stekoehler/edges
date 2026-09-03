import { analyzePlacementPhysics, comboInternalLegsValid, takeoffForJumpType } from '../src/lib/studio/placementPhysics'
import type { ProgramEvent } from '../src/lib/types'

function jumpEvent(code: string, exit?: { foot: string; edge: string }): ProgramEvent {
  return {
    id: 'e1',
    kind: 'element',
    label: code,
    time: { startSec: 0, durationSec: 1.6 },
    element: { code, type: 'jump' },
    exit: { pos: { x: 0, y: 0 }, foot: exit?.foot ?? 'R', edge: exit?.edge ?? 'BO' },
  }
}

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

// combo legs
const comboBlock = analyzePlacementPhysics(null, { code: '3Lz+3S', mode: 'jump' })
assert('3Lz+3S blocked', comboBlock?.severity === 'block')

const comboOk = analyzePlacementPhysics(null, { code: '3Lz+3T', mode: 'jump' })
assert('3Lz+3T allowed', comboOk?.severity !== 'block')

const comboLoop = analyzePlacementPhysics(null, { code: '3F+3S', mode: 'jump' })
assert('3F+3S blocked (salchow after flip)', comboLoop?.severity === 'block')

assert('2F+2F invalid combo', !comboInternalLegsValid('2F+2F'))
assert('2F+2Lz invalid combo', !comboInternalLegsValid('2F+2Lz'))
assert('2Lz+2T valid combo', comboInternalLegsValid('2Lz+2T'))
assert('1A+1Eu valid with euler connector', comboInternalLegsValid('1A+1Eu'))
// An Euler connects a jump's RBO landing to an LBI takeoff — its whole purpose is enabling a
// Salchow/Flip second jump. Toe Loop/Loop already take off directly from RBO and don't need
// (or work after) an Euler — this is the canonical case the connector exists for.
assert('3F+1Eu+3S valid combo (euler connects flip to salchow)', comboInternalLegsValid('3F+1Eu+3S'))
assert('1A+1Eu+2T invalid — Euler leaves LBI, Toe Loop needs RBO', !comboInternalLegsValid('1A+1Eu+2T'))

// sequence after prior jump
const afterJump = analyzePlacementPhysics(jumpEvent('3Lz'), { code: '3S', mode: 'jump' })
assert('3S after 3Lz warns', afterJump?.severity === 'warn')

const toeAfter = analyzePlacementPhysics(jumpEvent('3Lz'), { code: '3T', mode: 'jump' })
assert('3T after 3Lz info', toeAfter?.severity === 'info')

const axelAfter = analyzePlacementPhysics(jumpEvent('3Lz'), { code: '2A', mode: 'jump' })
assert('2A after 3Lz warns (LFO vs RBO)', axelAfter?.severity === 'warn')

// empty program hints
const lutzAlone = analyzePlacementPhysics(null, { code: '3Lz', mode: 'jump' })
assert('3Lz alone info', lutzAlone?.severity === 'info')

// takeoff metadata sanity
const lutzTakeoff = takeoffForJumpType('Lz')
assert('Lutz takeoff LBO', lutzTakeoff?.foot === 'L' && lutzTakeoff?.edge === 'BO')

// Euler's takeoff is the universal RBO jump landing (not its LBI landing) — it directly
// follows any prior jump, so a standalone Euler placed after one must not warn.
const eulerTakeoff = takeoffForJumpType('Eu')
assert('Euler takeoff RBO, not its LBI landing', eulerTakeoff?.foot === 'R' && eulerTakeoff?.edge === 'BO')

const eulerAfterAxel = analyzePlacementPhysics(jumpEvent('2A'), { code: '1Eu', mode: 'jump' })
assert('1Eu after 2A does not warn (RBO matches RBO)', eulerAfterAxel?.severity !== 'warn')

// non-jump mode silent
assert('spin mode null', analyzePlacementPhysics(jumpEvent('3Lz'), { code: 'CCoSp4', mode: 'spin' }) === null)

if (failed) {
  console.error(`[ERROR]: ${failed} placement physics test(s) failed`)
  process.exit(1)
}

console.log('[OK]: placement physics tests passed')
