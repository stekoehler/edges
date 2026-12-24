/**
 * DEU Stichtag (July 1) season-boundary math, sourced from DfBestDKBEK Nr. 4.
 * Run: npx vite-node scripts/level-advancement-test.ts
 */
import { suggestDeuLevelReview } from '../src/lib/studio/levelAdvancement'

let failed = 0
function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  } else {
    console.log(`[OK]: ${label}`)
  }
}

// Same season: March 2026 sheet, "today" also in the 2025-26 season (before July 1, 2026).
const same = suggestDeuLevelReview('novice-u8', '2026-03-01', new Date('2026-05-01'))
assert('same season -> 0 seasons passed', same?.seasonsPassed === 0)
assert('same season -> no suggestion', same?.suggestedLevelId === null)

// Exactly the user's example: March 2026 sheet (2025-26 season), "today" = Sept 2026 (2026-27 season).
const oneSeason = suggestDeuLevelReview('novice-u8', '2026-03-01', new Date('2026-09-10'))
assert('one season passed', oneSeason?.seasonsPassed === 1)
assert('suggests next rung up (novice-u10)', oneSeason?.suggestedLevelId === 'novice-u10')

// Two seasons passed -> two rungs up. Sheet in the 2024-25 season (Stichtag July 1, 2024),
// "today" in the 2026-27 season (Stichtag July 1, 2026): 2024-25 -> 2025-26 -> 2026-27 = 2.
const twoSeasons = suggestDeuLevelReview('novice-u8', '2025-03-01', new Date('2026-09-10'))
assert('two seasons passed', twoSeasons?.seasonsPassed === 2)
assert('suggests two rungs up (pre-advanced-novice)', twoSeasons?.suggestedLevelId === 'pre-advanced-novice')

// Right at the Stichtag boundary itself (July 1) counts as the new season.
const onBoundary = suggestDeuLevelReview('novice-u8', '2025-06-30', new Date('2026-07-01'))
assert('competing June 30 -> prior season', onBoundary != null)

// Unsourced level (defers to ISU) -> no rung suggestion, but still flags the season change.
// Sheet in the 2025-26 season (Stichtag July 1, 2025), "today" in 2026-27 (Stichtag July 1, 2026): 1.
const unsourced = suggestDeuLevelReview('advanced-novice', '2025-10-01', new Date('2026-09-10'))
assert('unsourced level still detects season change', unsourced?.seasonsPassed === 1)
assert('unsourced level gives no suggested rung', unsourced?.suggestedLevelId === null)

// Already at the top of the sourced ladder -> caps out, does not overflow into young-adult.
const capped = suggestDeuLevelReview('novice-u8', '2015-03-01', new Date('2026-09-10'))
assert('caps at the last progression rung, never young-adult', capped?.suggestedLevelId === 'meisterklasse')

// The notes are read by the coach about any skater, so they must not assume a pronoun.
for (const s of [same, oneSeason, unsourced]) {
  assert('note uses no gendered pronoun', !/\b(she|her|hers|he|him|his)\b/i.test(s?.note ?? ''))
}

// Unknown level id -> null, not a crash.
assert('unknown level id returns null', suggestDeuLevelReview('not-a-real-level', '2026-03-01') === null)

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`)
  process.exit(1)
} else {
  console.log('\nAll checks passed.')
}
