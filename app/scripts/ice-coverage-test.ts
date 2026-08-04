/**
 * iceCoverage.ts had three interacting bugs, all found by running the real bundled Junior
 * Ladies FS fixture through it rather than trusting the formulas by inspection. Two follow-ups
 * came from Stefan noting the fixed score was still surprisingly low for a well-covered program:
 * a coverage ceiling (100% rink coverage was never realistic — see the ceiling section below),
 * and a re-tuned weightedFraction cap — the original flat 0.5s cap was picked before the ceiling
 * existed and turned out stricter than real per-cell dwell warranted (median touched-cell dwell
 * on the real fixture was 0.27s, well under it). The cap is now derived from cell size and design
 * speed (weightedCoverageCapSec) instead of a flat constant, so it stays correct if a coach
 * changes design speed rather than silently drifting wrong.
 *   1. zoneTime fractions summed to ~18%, not 100% — zoneDwell (raw per-sample seconds) was
 *      divided by a grid-cell-stamped total (~7x inflated by blade-width disc stamping), a unit
 *      mismatch. This also corrupted balanceScore's entropy math and made the "sparse zones"
 *      note fire on 7 of 8 zones on a well-covered program.
 *   2. weightedFraction (55% of stretchIndex) computed to ~0.01 on that same well-covered
 *      program — the formula's denominator (rinkArea × 60) was ~100x too large for any
 *      realistic program, so half the headline score was numerically dead.
 *   3. The heatmap normalized every cell against the single hottest cell (always a held
 *      spin/pose), so 90% of touched cells rendered near-invisible (~9% opacity) even on a
 *      program with real glide-path coverage.
 * These assertions target the invariants that were broken, not just the presence of a fix.
 * Run: npx vite-node scripts/ice-coverage-test.ts
 */
import {
  computeIceCoverage,
  DEFAULT_CELL_SIZE_M,
  ICE_ZONE_IDS,
  ROUTING_EFFICIENCY_ASSUMPTION,
  weightedCoverageCapSec,
} from '../src/lib/studio/iceCoverage'
import { DEFAULT_GLIDE_SPEED_MPS } from '../src/lib/studio/pathMetrics'
import { RINK_LENGTH_M, RINK_WIDTH_M } from '../src/lib/rink/sheet-geometry'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

const WEIGHTED_COVERAGE_CAP_SEC = weightedCoverageCapSec(DEFAULT_CELL_SIZE_M, DEFAULT_GLIDE_SPEED_MPS)

let failed = 0
function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function heldEvent(id: string, x: number, y: number, startSec: number, durationSec: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    time: { startSec, durationSec },
    entry: { pos: { x, y } },
    exit: { pos: { x, y } },
  }
}

// Four anchors, one well inside each of four distinct, non-adjacent zones — far enough from
// rink edges and each other that blade-width discs (radius 0.75m) never cross a zone boundary
// or overlap another anchor's disc. No pathCurve on any event, so collectTrajectorySamples
// yields exactly one hold sample per event at its own duration — raw dwell is then fully
// hand-computable (4 events, no glide-path time to account for).
const quarterL = RINK_LENGTH_M / 4 // 15 for the standard 60m rink
const quarterW = RINK_WIDTH_M / 4 // 7.5 for the standard 30m rink
const doc: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'iso_60x30', units: 'meters', origin: 'center', axes: 'x_long_y_short_z_up' },
  music: { durationSec: 200 },
  events: [
    heldEvent('a', -quarterL * 1.5, quarterW, 0, 2), // tl
    heldEvent('b', quarterL / 2, quarterW, 3, 3), // tmr
    heldEvent('c', -quarterL * 1.5, -quarterW, 7, 1), // bl
    heldEvent('d', quarterL * 1.5, -quarterW, 9, 4), // br
  ],
}

const result = computeIceCoverage(doc.events)
check('coverage computed', result != null)
if (result) {
  const zoneSum = ICE_ZONE_IDS.reduce((s, z) => s + result.zoneTime[z], 0)
  check(`zoneTime fractions sum to 1 (got ${zoneSum.toFixed(4)}) — the actual bug found`, Math.abs(zoneSum - 1) < 1e-6)

  check(
    `zoneTime matches the hand-computed 2/3/1/4s split (tl=0.2, tmr=0.3, bl=0.1, br=0.4)`,
    Math.abs(result.zoneTime.tl - 0.2) < 0.01 &&
      Math.abs(result.zoneTime.tmr - 0.3) < 0.01 &&
      Math.abs(result.zoneTime.bl - 0.1) < 0.01 &&
      Math.abs(result.zoneTime.br - 0.4) < 0.01,
  )
  check(
    'untouched zones (tr, bml, bmr) are exactly 0, not a phantom share',
    result.zoneTime.tr === 0 && result.zoneTime.bml === 0 && result.zoneTime.bmr === 0,
  )

  // No glide paths in this fixture, so raw dwell is exactly the sum of the four held durations —
  // this is the number that was previously inflated ~7x by blade-width disc stamping.
  check(
    `totalDwellSec is the raw 2+3+1+4=10s, not grid-stamp-inflated (got ${result.totalDwellSec.toFixed(2)})`,
    Math.abs(result.totalDwellSec - 10) < 0.05,
  )
}

// --- weightedFraction: a long hold must not dominate more than a hold that already clears the
// cap — that's the entire point of capping each cell's contribution before summing. -------------

function soloHoldResult(durationSec: number) {
  const soloDoc: ProgramDocument = {
    ...doc,
    events: [heldEvent('solo', 0, 0, 0, durationSec)],
  }
  return computeIceCoverage(soloDoc.events)!
}

const shortHold = soloHoldResult(WEIGHTED_COVERAGE_CAP_SEC / 5) // well under the cap
const atCapHold = soloHoldResult(WEIGHTED_COVERAGE_CAP_SEC) // exactly at the cap
const wayOverHold = soloHoldResult(WEIGHTED_COVERAGE_CAP_SEC * 40) // a long spin-length hold

check(
  'a hold under the cap contributes less than a hold at the cap',
  shortHold.weightedFraction < atCapHold.weightedFraction,
)
check(
  `a hold 40x past the cap scores ~the same as one exactly at the cap (${wayOverHold.weightedFraction.toFixed(4)} vs ${atCapHold.weightedFraction.toFixed(4)}) — the cap is doing its job`,
  Math.abs(wayOverHold.weightedFraction - atCapHold.weightedFraction) < 1e-6,
)
check('weightedFraction stays within [0, 1]', wayOverHold.weightedFraction <= 1 && wayOverHold.weightedFraction >= 0)

// --- Heatmap: a moderate cell must render meaningfully visible even next to an extreme hotspot,
// not get washed out to near-zero by a single outlier (the max-normalization bug). --------------

// 20 graduated holds (0.1s to 2.0s, spaced 2.5m apart so blade-width discs never overlap) plus
// one 20s outlier hold, standing in for "lots of ordinary glide/element coverage plus one long
// spin" — the shape that made the old max-normalization heatmap look nearly blank.
const graduated: ProgramEvent[] = Array.from({ length: 20 }, (_, i) =>
  heldEvent(`mod${i}`, -25 + i * 2.5, 5, 30 + i, 0.1 + i * 0.1),
)
const mixedDoc: ProgramDocument = {
  ...doc,
  events: [heldEvent('hot', 0, -10, 0, 20), ...graduated],
}
const mixed = computeIceCoverage(mixedDoc.events)!
const normalized = [...mixed.heatmap.normalized].filter((v) => v > 0)
const sorted = [...normalized].sort((a, b) => a - b)
const median = sorted[Math.floor(sorted.length / 2)]!
check(
  `median touched cell renders well above the opacity floor (normalized=${median.toFixed(3)}) — was ~0.014 pre-fix on the real fixture`,
  median > 0.1,
)
check('at least one cell clips to full brightness (the outlier hold)', normalized.some((v) => v >= 1))

// --- Coverage ceiling: 100% of the rink was never a realistic target. Stefan's follow-up —
// "48 is rather low for the sample prog, there's only so much ice that can be covered" — led to
// rescaling weightedFraction against a per-program realistic ceiling instead of the flat rink
// area. ---------------------------------------------------------------------------------------

check(
  'no musicDurationSec -> ceiling defaults to 1 (backward compatible, no rescale)',
  computeIceCoverage(doc.events)!.coverageCeilingFraction === 1,
)

const withCeiling = computeIceCoverage(doc.events, {
  musicDurationSec: 200,
  requiredSpinCount: 3,
})!
// Hand-computed: 3 required spins × 8s stationary = 24s deducted from 200s -> 176s available
// glide time -> 176 * 5.5m/s * 1.5m blade = 1452m2 theoretical max -> × 0.6 routing efficiency
// / 1800m2 rink area.
const expectedCeiling =
  Math.min(1, ((200 - 3 * 8) * DEFAULT_GLIDE_SPEED_MPS * 1.5 * ROUTING_EFFICIENCY_ASSUMPTION) / (RINK_LENGTH_M * RINK_WIDTH_M))
check(
  `coverageCeilingFraction matches the hand-derived formula (got ${withCeiling.coverageCeilingFraction.toFixed(4)}, expected ${expectedCeiling.toFixed(4)})`,
  Math.abs(withCeiling.coverageCeilingFraction - expectedCeiling) < 1e-6,
)
// This doc's raw coverage is tiny (~0.4% of the rink), so the mild 3-spin ceiling above doesn't
// move stretchIndex's rounded integer at all — need a much smaller ceiling (most of the program
// duration consumed by required spins) to see the rescale clearly outweigh rounding.
const tinyCeilingResult = computeIceCoverage(doc.events, {
  musicDurationSec: 200,
  requiredSpinCount: 24,
})!
check(
  `a much smaller ceiling raises stretchIndex for identical raw coverage (${tinyCeilingResult.stretchIndex} vs unscaled ${computeIceCoverage(doc.events)!.stretchIndex})`,
  tinyCeilingResult.stretchIndex > computeIceCoverage(doc.events)!.stretchIndex,
)

const moreSpinsCeiling = computeIceCoverage(doc.events, {
  musicDurationSec: 200,
  requiredSpinCount: 6,
})!.coverageCeilingFraction
check(
  'more required spins -> less available glide time -> a lower ceiling',
  moreSpinsCeiling < withCeiling.coverageCeilingFraction,
)

const longProgramCeiling = computeIceCoverage(doc.events, {
  musicDurationSec: 600,
  requiredSpinCount: 0,
})!.coverageCeilingFraction
check('ceiling never exceeds 1 even for an implausibly long program', longProgramCeiling <= 1)

// --- weightedCoverageCapSec: derived from cell size / speed, not a flat constant, so it stays
// physically correct if a coach changes design speed instead of silently miscalibrating. --------

check(
  'cap at half speed is exactly double the cap at default speed (more time to cross the same cell)',
  Math.abs(
    weightedCoverageCapSec(DEFAULT_CELL_SIZE_M, DEFAULT_GLIDE_SPEED_MPS / 2) -
      weightedCoverageCapSec(DEFAULT_CELL_SIZE_M, DEFAULT_GLIDE_SPEED_MPS) * 2,
  ) < 1e-9,
)
// A held anchor's dwell is fixed (explicit time.durationSec), independent of speedMps — only the
// cap itself moves with speed. Pick a duration strictly between the normal-speed cap (~0.18s) and
// the half-speed cap (~0.36s): at normal speed it clears the (smaller) cap for full credit; at
// half speed it falls short of the (larger) cap for partial credit — a faster design speed sets
// an easier bar to fully clear, so it should credit this dwell MORE, not less.
const capAtNormalSpeed = weightedCoverageCapSec(DEFAULT_CELL_SIZE_M, DEFAULT_GLIDE_SPEED_MPS)
const capAtHalfSpeed = weightedCoverageCapSec(DEFAULT_CELL_SIZE_M, DEFAULT_GLIDE_SPEED_MPS / 2)
const intermediateDwell = (capAtNormalSpeed + capAtHalfSpeed) / 2
const normalSpeedResult = soloHoldResult(intermediateDwell)
const halfSpeedDoc: ProgramDocument = { ...doc, events: [heldEvent('solo', 0, 0, 0, intermediateDwell)] }
const halfSpeedResult = computeIceCoverage(halfSpeedDoc.events, { speedMps: DEFAULT_GLIDE_SPEED_MPS / 2 })!
check(
  'a faster design speed (smaller cap) credits the same intermediate dwell more, not less',
  normalSpeedResult.weightedFraction > halfSpeedResult.weightedFraction,
)

if (failed) {
  console.error(`[ERROR]: ${failed} ice-coverage-test assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: ice-coverage-test passed')
