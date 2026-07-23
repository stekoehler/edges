/**
 * Jump combo connector suggestion for Design builder +.
 * Run: npx vite-node scripts/jump-combo-connector-test.ts
 */

import type { JumpSegment } from '../src/lib/elementCode'
import { suggestComboConnectorSegment } from '../src/lib/studio/placementPhysics'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function seg(rotations: number, type: JumpSegment['type']): JumpSegment {
  return { rotations, type }
}

function main() {
  const flipFirst: JumpSegment[] = [seg(3, 'F')]
  const flipConnector = suggestComboConnectorSegment(flipFirst)
  check('3F + suggests 1Eu', flipConnector?.type === 'Eu' && flipConnector.rotations === 1)

  const toeFirst: JumpSegment[] = [seg(3, 'T')]
  check('3T + no auto connector', suggestComboConnectorSegment(toeFirst) === null)

  const empty: JumpSegment[] = [{}]
  check('incomplete leg suggests nothing', suggestComboConnectorSegment(empty) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: jump-combo-connector-test passed')
}

main()
