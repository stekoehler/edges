import { analyzePlacementPhysics } from '../src/lib/studio/placementPhysics'
import type { ProgramEvent } from '../src/lib/types'

function jumpEvent(code: string): ProgramEvent {
  return {
    id: 'e1',
    kind: 'element',
    label: code,
    time: { startSec: 0, durationSec: 1.6 },
    element: { code, type: 'jump' },
    exit: { pos: { x: 0, y: 0 }, foot: 'R', edge: 'BO' },
  }
}

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const comboBlock = analyzePlacementPhysics(null, { code: '3Lz+3S', mode: 'jump' })
assert('3Lz+3S blocked', comboBlock?.severity === 'block')

const comboOk = analyzePlacementPhysics(null, { code: '3Lz+3T', mode: 'jump' })
assert('3Lz+3T allowed', comboOk?.severity !== 'block')

const afterJump = analyzePlacementPhysics(jumpEvent('3Lz'), { code: '3S', mode: 'jump' })
assert('3S after 3Lz warns', afterJump?.severity === 'warn')

const toeAfter = analyzePlacementPhysics(jumpEvent('3Lz'), { code: '3T', mode: 'jump' })
assert('3T after 3Lz info', toeAfter?.severity === 'info')

if (failed) {
  console.error(`[ERROR]: ${failed} placement physics test(s) failed`)
  process.exit(1)
}

console.log('[OK]: placement physics tests passed')
