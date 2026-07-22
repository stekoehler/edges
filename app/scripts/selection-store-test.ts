/**
 * Movement multi-select — shift-click timeline clips.
 * Run: npx vite-node scripts/selection-store-test.ts
 */

import {
  clearMovementSelection,
  movementSelect,
  shiftExtendMovementSelection,
  toggleMovementSelection,
} from '../src/lib/document/domains/movementSelection.svelte'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  clearMovementSelection()
  toggleMovementSelection('a', true)
  toggleMovementSelection('b', true)
  check('additive multi-select', movementSelect.ids.join(',') === 'a,b')

  toggleMovementSelection('a', true)
  check('toggle removes id', movementSelect.ids.join(',') === 'b')

  clearMovementSelection()
  shiftExtendMovementSelection('b', 'a')
  check('shift extend includes anchor', movementSelect.ids.join(',') === 'a,b')

  clearMovementSelection()
  shiftExtendMovementSelection('a', null)
  check('shift-only first pick', movementSelect.ids.join(',') === 'a')

  clearMovementSelection()
  check('clear resets', movementSelect.ids.length === 0)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: selection-store-test passed')
}

main()
