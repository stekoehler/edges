/**
 * Rinkside transport snap — element-boundary seek helpers.
 * Run: npx vite-node scripts/rinkside-transport-snap-test.ts
 */

import {
  RINKSIDE_TRANSPORT_SNAP_THRESHOLD_SEC,
  snapTransportSecToBoundaries,
  snapTransportSecToEventStart,
  stepTransportToAdjacentEventStart,
} from '../src/lib/document/read'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const fixture: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'isu', units: 'm', origin: 'center' },
  music: { durationSec: 180 },
  meta: { title: 'Snap fixture' },
  chapters: [{ id: 'ch1', label: 'Opening', startSec: 0, endSec: 90 }],
  events: [
    {
      id: 'e1',
      kind: 'element',
      label: '3Lz',
      time: { startSec: 10, durationSec: 4 },
      element: { type: 'jump_solo', code: '3Lz' },
    },
    {
      id: 'e2',
      kind: 'element',
      label: 'StSq',
      time: { startSec: 70, durationSec: 8 },
      element: { type: 'step', code: 'StSq' },
    },
    {
      id: 'e3',
      kind: 'element',
      label: '2A',
      time: { startSec: 120, durationSec: 3 },
      element: { type: 'jump_solo', code: '2A' },
    },
  ],
}

check('default threshold', RINKSIDE_TRANSPORT_SNAP_THRESHOLD_SEC === 1.5)

check('snap near e1 start', snapTransportSecToEventStart(fixture, 10.8) === 10)
check('snap near e2 start', snapTransportSecToEventStart(fixture, 69.2) === 70)
check('snap to chapter start', snapTransportSecToBoundaries(fixture, 1.2) === 0)
check('snap far from starts keeps sec', snapTransportSecToEventStart(fixture, 50) === 50)
check('snap empty doc', snapTransportSecToEventStart(null, 12) === 12)

check('step back from gap', stepTransportToAdjacentEventStart(fixture, 50, -1) === 10)
check('step back from e2', stepTransportToAdjacentEventStart(fixture, 72, -1) === 10)
check('step forward from gap', stepTransportToAdjacentEventStart(fixture, 50, 1) === 70)
check('step forward from e3', stepTransportToAdjacentEventStart(fixture, 125, 1) === 120)
check('step empty doc', stepTransportToAdjacentEventStart(null, 12, 1) === 12)

if (failed) {
  console.error(`[ERROR]: ${failed} rinkside transport snap test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: rinkside transport snap tests passed')
