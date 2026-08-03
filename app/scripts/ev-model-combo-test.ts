/**
 * Combo EV must model each leg's success chance independently, not fail the whole combo
 * together. Previously `outcomeValues`'s combo branch built "under"/"downgrade" by degrading
 * EVERY leg at once (`parts.map(p => p + '<').join('+')`), so a combo's expected value could
 * only ever be "fully clean" or "fully degraded" — there was no way to represent "leg one is
 * clean, leg two under-rotates," even though that's the common real case and the scoring engine
 * itself (elementValueForTables) can price exactly that mixed code correctly.
 * Run: npx vite-node scripts/ev-model-combo-test.ts
 */
import { elementEv } from '../src/lib/engine/evModel'
import { elementValue } from '../src/lib/engine/score'
import type { ProgramDocument } from '../src/lib/types'
import type { RosterEntry } from '../src/lib/types-athlete'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const doc: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'iso_60x30', units: 'meters', origin: 'center', axes: 'x_long_y_short_z_up' },
  music: { durationSec: 160 },
  events: [],
}

function profileWithJumps(
  entries: RosterEntry[],
): { roster: { jumps: RosterEntry[]; spins: RosterEntry[]; steps: RosterEntry[] } } {
  return { roster: { jumps: entries, spins: [], steps: [] } }
}

// --- Per-leg entries the OLD code couldn't use at all -----------------------------------

// No entry exists for the literal combo code "3Lz+3T" — only for each leg separately. The old
// implementation looked up `entry = rosterEntryForCode(profile, fullComboCode)` and only ever
// consulted THAT single entry's outcomeDistribution, so this data was invisible to it entirely.
const legOnlyProfile = profileWithJumps([
  { code: '3Lz', outcomeDistribution: { clean: 0.5, under: 0.5 } },
  { code: '3T', outcomeDistribution: { clean: 1 } },
])
const legOnlyResult = elementEv('3Lz+3T', undefined, doc, legOnlyProfile)
check(
  'per-leg-only distributions are now used (evTier outcome-distribution)',
  legOnlyResult.evTier === 'outcome-distribution',
)

const fullClean = elementValue('3Lz+3T', doc) ?? 0
const leg1UnderOnly = elementValue('3Lz<+3T', doc) ?? 0
// 3Lz clean 50% / under 50% (leg 2 always clean) — independent draw means EV is the exact
// weighted blend of "both clean" and "only leg one under," never a monolithic "both under."
const expectedLegOnlyEv = 0.5 * fullClean + 0.5 * leg1UnderOnly
check(
  'EV is the exact per-leg-independent blend, not a whole-combo average',
  Math.abs(legOnlyResult.ev - expectedLegOnlyEv) < 0.0005,
)
check(
  'EV is strictly between fully-clean and leg-one-under-only (genuine partial degradation)',
  legOnlyResult.ev < fullClean && legOnlyResult.ev > leg1UnderOnly,
)

// --- One entry attached to the combo-level code (legacy shape) still goes per-leg now ------

const comboLevelEntry: RosterEntry = {
  code: '3Lz+3T',
  outcomeDistribution: { clean: 0.5, under: 0.5 },
}
const comboLevelResult = elementEv('3Lz+3T', comboLevelEntry, doc, profileWithJumps([comboLevelEntry]))
const bothUnder = elementValue('3Lz<+3T<', doc) ?? 0
// Each leg independently draws clean(0.5)/under(0.5) from the SAME distribution (no per-leg
// data exists here, so both legs fall back to the one combo-level entry) — 25% both clean,
// 25% both under, 50% split one-clean-one-under (symmetric since both legs share the same
// distribution and 3Lz<+3T vs 3Lz+3T< are two distinct, generally different-valued codes).
const leg2UnderOnly = elementValue('3Lz+3T<', doc) ?? 0
const expectedComboLevelEv =
  0.25 * fullClean + 0.25 * leg1UnderOnly + 0.25 * leg2UnderOnly + 0.25 * bothUnder
check(
  'combo-level-only distribution still models each leg independently (25/25/25/25 split)',
  Math.abs(comboLevelResult.ev - expectedComboLevelEv) < 0.0005,
)
// Note: for a clean/under-only split shared identically across both legs, this 4-way blend is
// *numerically* identical to the old 2-way "both together" approximation — jump combination
// scoring sums each leg's own value with no cross-term, so 0.25*(vA+vB) + 0.25*(vA<+vB) +
// 0.25*(vA+vB<) + 0.25*(vA<+vB<) collapses to 0.5*(vA+vB) + 0.5*(vA<+vB<) by linearity. That's
// a coincidence of this particular symmetric, no-fall input, not evidence the fix is a no-op —
// finding 1 above already proves the model is genuinely per-leg (data the old code couldn't
// even see). The fall case below is where the two models diverge even for a shared distribution.

// --- Two independent falls must cost more than one — the whole-combo model could only ever
// apply ONE flat fall deduction no matter how many legs were actually involved. -------------

const fallProfile: RosterEntry = {
  code: '3Lz+3T',
  outcomeDistribution: { clean: 0.5, fall: 0.5 },
}
const fallResult = elementEv('3Lz+3T', fallProfile, doc, profileWithJumps([fallProfile]))
// A falling leg prices off its downgrade (<<) suffix when the catalogue has one (it does for
// both these jumps) — mirrors the solo-jump fallback (downgrade if it exists, else under).
const leg1FallOnly = (elementValue('3Lz<<+3T', doc) ?? 0) - 1.0
const leg2FallOnly = (elementValue('3Lz+3T<<', doc) ?? 0) - 1.0
const bothFall = (elementValue('3Lz<<+3T<<', doc) ?? 0) - 2.0
const expectedFallEv = 0.25 * fullClean + 0.25 * leg1FallOnly + 0.25 * leg2FallOnly + 0.25 * bothFall
check(
  'two independent falls subtract two point deductions, not one shared deduction',
  Math.abs(fallResult.ev - expectedFallEv) < 0.0005,
)
check(
  'a fall on either leg is strictly worse than never falling',
  fallResult.ev < fullClean,
)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: ev-model-combo-test passed')
