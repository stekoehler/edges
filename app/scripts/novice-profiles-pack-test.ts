/**
 * Comm 2770 novice profile pack — auto-resolve from ISU category on skater tab.
 * Run: npx vite-node scripts/novice-profiles-pack-test.ts
 */
import { loadRequirementsProfile } from '../src/lib/data/registry'
import {
  DEFAULT_COMPETITION_SEASON,
  deriveRulesetProfile,
  type ProfileGender,
  type ProgramContextAxes,
} from '../src/lib/studio/rulesetResolver'
import { resolveComplianceCategory } from '../src/lib/studio/ageGroupResolver'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const roster = { jumps: [], spins: [], steps: [] }

const NOVICE_SINGLES: Array<{
  category: string
  gender: ProfileGender
  segment: 'short' | 'free'
  duration: number
}> = [
  { category: 'basic-novice', gender: 'ladies', segment: 'free', duration: 150 },
  { category: 'basic-novice', gender: 'men', segment: 'free', duration: 150 },
  { category: 'intermediate-novice', gender: 'ladies', segment: 'free', duration: 150 },
  { category: 'intermediate-novice', gender: 'men', segment: 'free', duration: 150 },
  { category: 'advanced-novice', gender: 'ladies', segment: 'short', duration: 140 },
  { category: 'advanced-novice', gender: 'men', segment: 'short', duration: 140 },
  { category: 'advanced-novice', gender: 'ladies', segment: 'free', duration: 180 },
  { category: 'advanced-novice', gender: 'men', segment: 'free', duration: 180 },
]

for (const row of NOVICE_SINGLES) {
  const seg = row.segment === 'short' ? 'sp' : 'fs'
  const id = `isu.singles.${DEFAULT_COMPETITION_SEASON}.${row.category}.${row.gender}.${seg}`
  const profile = loadRequirementsProfile(id)
  assert(profile?.profileId === id, `loaded ${id}`)
  assert(profile?.durationSec.target === row.duration, `${id} duration`)
  assert(profile?.source?.includes('2770'), `${id} cites Comm 2770`)

  const axes: ProgramContextAxes = {
    discipline: 'singles',
    segment: row.segment,
    category: row.category,
    gender: row.gender,
    season: DEFAULT_COMPETITION_SEASON,
  }
  assert(deriveRulesetProfile(axes)?.id === id, `derive ${id}`)
}

const daughter = normalizeAthleteProfile({
  athleteId: 'novice',
  label: 'Novice skater',
  discipline: 'singles',
  isuCategory: 'intermediate-novice',
  roster,
})
assert(
  resolveComplianceCategory(daughter) === 'intermediate-novice',
  'isuCategory maps to intermediate-novice profile category',
)
assert(
  deriveRulesetProfile({
    discipline: 'singles',
    segment: 'free',
    category: 'intermediate-novice',
    gender: 'ladies',
    season: DEFAULT_COMPETITION_SEASON,
  })?.id === `isu.singles.${DEFAULT_COMPETITION_SEASON}.intermediate-novice.ladies.fs`,
  'daughter intermediate novice ladies FS resolves',
)

assert(
  loadRequirementsProfile(
    `isu.singles.${DEFAULT_COMPETITION_SEASON}.advanced-novice.ladies.fs`,
  )?.jumps?.passes === 5,
  'advanced novice FS max 5 jumps (Comm 2770)',
)

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true, count: NOVICE_SINGLES.length }) + '\n')
