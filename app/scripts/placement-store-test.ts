/**
 * Placement store — ghost arm/clear and footnote notices.
 * Run: npx vite-node scripts/placement-store-test.ts
 */

import { get } from 'svelte/store'
import {
  beginPlacementGhost,
  clearPlacement,
  flashPlacementNotice,
  placementGhost,
  placementNotice,
} from '../src/lib/document/domains/placementStore'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  flashPlacementNotice('Armed 2A')
  check('placement notice flashes', get(placementNotice) === 'Armed 2A')

  beginPlacementGhost({ code: '2A', mode: 'jump' })
  check('ghost armed', get(placementGhost)?.payload?.code === '2A')

  clearPlacement()
  check('ghost cleared', get(placementGhost) === null)

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: placement-store-test passed')
}

main()
