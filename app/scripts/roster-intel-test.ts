import { isJumpTypeKnown, isRotationKnown } from '../src/lib/rosterIntel'

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

// Roster with known jumps but no Euler entry (Euler is never a roster-grid column —
// it isn't an individually scored jump). Combo builder must still offer it.
const keys = new Set(['2A', '3S', '3T'])

assert('Euler type is always known, roster or not', isJumpTypeKnown('Eu', undefined, keys))
assert('Euler stays known at any rotation count', isJumpTypeKnown('Eu', 1, keys))
assert('Euler rotation count is always known', isRotationKnown(1, 'Eu', keys))
assert('Euler known even against an empty roster', isJumpTypeKnown('Eu', undefined, new Set()))

// Non-Euler jump types are unaffected by the Euler carve-out.
assert('unrostered jump type still reads unknown', !isJumpTypeKnown('Lz', undefined, keys))
assert('rostered jump type still reads known', isJumpTypeKnown('S', 3, keys))

if (failed) {
  console.error(`[ERROR]: ${failed} roster intel test(s) failed`)
  process.exit(1)
}

console.log('[OK]: roster intel tests passed')
