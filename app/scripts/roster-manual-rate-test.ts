/**
 * A success rate the coach typed in is theirs: a scoresheet import must not blend into it.
 * Run: npx vite-node scripts/roster-manual-rate-test.ts
 */
import { mergeScoresheetIntoRoster } from '../src/lib/import/scoresheetRosterMerge'
import type { ParsedScoresheet } from '../src/lib/import/scoresheetParser'
import {
  nextJumpRosterAfterSuccessRate,
  nextRosterAfterSuccessRate,
  toggleJumpRosterKnown,
} from '../src/lib/studio/jumpRoster'
import { normalizeAthleteProfile, type AthleteProfile } from '../src/lib/types-athlete'

let failed = 0
function check(label: string, cond: boolean) {
  if (cond) return
  console.error(`[FAIL]: ${label}`)
  failed++
}

const element = (index: number, code: string) => ({
  index, code, baseValue: 3, goe: -1, judgeMarks: [-3, -3, -3], finalValue: 2,
})
const sheet: ParsedScoresheet = {
  rank: 1, skaterName: '[skater]', nation: 'TST', startingNumber: 1,
  tss: 0, tes: 0, pcs: 0, deductions: 0, components: [], warnings: [],
  elements: [element(1, '2A<'), element(2, '3S<'), element(3, '2F<'), element(4, 'LSp4')],
}

const typed: AthleteProfile = {
  athleteId: 'a', label: '[skater]', discipline: 'singles',
  roster: {
    // 2A: edited on an existing entry. 3S: typed for a jump not in the list yet. 2F: only ticked.
    jumps: toggleJumpRosterKnown(
      nextJumpRosterAfterSuccessRate(
        nextJumpRosterAfterSuccessRate([{ code: '2A', successRate: 0.75 }], '2A', 0.9), '3S', 0.6,
      ), '2F'),
    spins: nextRosterAfterSuccessRate([], 'LSp4', 0.95),
    steps: [],
  },
}
// As it comes back after saving and reopening.
const roster = normalizeAthleteProfile(JSON.parse(JSON.stringify(typed))).roster
const merged = mergeScoresheetIntoRoster(roster, [sheet], '2026-01-01')
const jump = (code: string) => merged.roster.jumps.find((e) => e.code === code)

check('an edited rate stays', jump('2A')?.successRate === 0.9)
check('a rate typed for a new jump stays', jump('3S')?.successRate === 0.6)
check('a typed spin rate stays', merged.roster.spins[0]?.successRate === 0.95)
check('a jump that was only ticked still learns from the sheet', jump('2F')?.successRate !== 0.75)
check('the coach is told which were kept', merged.skippedManualOverrideCodes.join() === '2A,3S,LSp4')

// The way back: take the jump off the list and add it again.
const reset = toggleJumpRosterKnown(toggleJumpRosterKnown(roster.jumps, '2A'), '2A')
const after = mergeScoresheetIntoRoster({ ...roster, jumps: reset }, [sheet], '2026-01-01')
check('removing and re-adding a jump lets imports set it again', after.updatedCodes.includes('2A'))

if (failed) {
  console.error(`[ERROR]: ${failed} manual rate check(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: roster-manual-rate-test passed')
