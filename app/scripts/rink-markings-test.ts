/**
 * Rink line presets + hockey overlay geometry.
 * Run: npx vite-node scripts/rink-markings-test.ts
 */

import {
  FACE_OFF_DOT_RADIUS_M,
  normalizeRinkPrefs,
  resolveRinkMarkings,
} from '../src/lib/rink/rinkMarkings'
import { verticalLineMarkingExtents, verticalLineRinkExtents } from '../src/lib/rink/sheet-geometry'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  const iihfOn = resolveRinkMarkings('iihf', true)
  check('iihf blue line', iihfOn.blueLineOffsetM === 6)
  check('iihf goal line', iihfOn.goalLineOffsetM === 26)
  check('iihf overlay on', iihfOn.showHockeyOverlay)
  check('iihf four end-zone circles', iihfOn.endZoneCircleCenters.length === 4)
  check('iihf center circle', iihfOn.centerCircleRadiusM === 3)

  const isuForcedOff = resolveRinkMarkings('isu_quarter', true)
  check('isu overlay forced off', !isuForcedOff.showHockeyOverlay)
  check('isu blue line unchanged', isuForcedOff.blueLineOffsetM === 15)

  const nhlOff = resolveRinkMarkings('nhl_scaled', false)
  check('nhl blue line', nhlOff.blueLineOffsetM === 7.5)
  check('nhl overlay off', !nhlOff.showHockeyOverlay)

  const normalized = normalizeRinkPrefs('isu_quarter', true)
  check('normalize clears hockey on isu', !normalized.showHockeyMarkers)

  check('face-off dot radius', FACE_OFF_DOT_RADIUS_M > 0)

  const goalExtents = verticalLineRinkExtents(26)
  check('goal line clipped below full width', goalExtents.ymax < 15)
  check('goal line still spans ice', goalExtents.ymax > 12)
  check('goal line symmetric', goalExtents.ymin === -goalExtents.ymax)

  const goalMarking = verticalLineMarkingExtents(26)
  check('marking inset by board width only', goalMarking.ymax < goalExtents.ymax)
  check('marking flush trim is board stroke', Math.abs(goalExtents.ymax - goalMarking.ymax - 0.3) < 0.001)

  const centerExtents = verticalLineRinkExtents(0)
  check('center line full width at edge', centerExtents.ymin === -15 && centerExtents.ymax === 15)
  const centerMarking = verticalLineMarkingExtents(0)
  check('center marking flush with board', centerMarking.ymax === 15 - 0.3)

  // Exact endboard boundary (xm = halfLength = 30) must still return the correct clipped
  // width from the corner-arc formula, not fall through to a zero-length line — the arc is
  // continuous right up to and including this point (dx=r, dy=0 there), only genuinely
  // outside the rink (xm > 30) should collapse to zero.
  const endboardExtents = verticalLineRinkExtents(30)
  check('endboard boundary is not a degenerate zero-length line', endboardExtents.ymax > 0)
  check('endboard boundary matches the corner-arc value (15 - 8 = 7)', Math.abs(endboardExtents.ymax - 7) < 0.001)
  check('endboard boundary symmetric', endboardExtents.ymin === -endboardExtents.ymax)

  const beyondBoardExtents = verticalLineRinkExtents(30.5)
  check('beyond the endboard is still degenerate', beyondBoardExtents.ymax === 0)

  if (failed) {
    console.error(`[ERROR]: ${failed} rink-markings test(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: rink-markings-test passed')
}

main()
