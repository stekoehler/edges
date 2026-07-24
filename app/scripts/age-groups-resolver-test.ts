/**
 * Three-axis age group resolver — PCS + glide precedence.
 * Run: npx vite-node scripts/age-groups-resolver-test.ts
 */
import {
  levelsForAthlete,
  listLevelsForJurisdiction,
  plannedPcsTotal,
  resolveAthleteLevel,
  resolveComplianceCategory,
  resolveGlideSpeedMps,
  resolvePcsBaseline,
} from '../src/lib/studio/ageGroupResolver'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const baseRoster = { jumps: [], spins: [], steps: [] }

// Legacy ageGroup junior (reference fixture path)
const legacyJunior = normalizeAthleteProfile({
  athleteId: 't1',
  label: 'Legacy junior',
  discipline: 'singles',
  ageGroup: 'junior',
  roster: baseRoster,
})
const legacyPcs = resolvePcsBaseline(legacyJunior, 'short')
assert(legacyPcs.source === 'age-preset', 'legacy junior source')
assert(legacyPcs.composition === 6.75, 'legacy junior composition')
assert(plannedPcsTotal(legacyPcs) === 20.0, 'legacy junior short PCS total')

// USFS grassroots via domestic axis
const grassroots = normalizeAthleteProfile({
  athleteId: 't2',
  label: 'Grassroots',
  discipline: 'singles',
  jurisdiction: 'usfs',
  domesticLevel: 'grassroots',
  roster: baseRoster,
})
const grassrootsPcs = resolvePcsBaseline(grassroots, 'short')
assert(grassrootsPcs.composition === 2.5, 'usfs grassroots composition')
assert(grassrootsPcs.source === 'age-preset', 'grassroots source')

// ISU basic novice
const basicNovice = normalizeAthleteProfile({
  athleteId: 't3',
  label: 'Basic novice',
  discipline: 'singles',
  isuCategory: 'basic-novice',
  roster: baseRoster,
})
const novicePcs = resolvePcsBaseline(basicNovice, 'free')
assert(novicePcs.levelId === 'basic-novice', 'basic novice level id')
assert(novicePcs.segmentFactor === 1.67, 'free segment factor')

// ISU wins when both domestic + isuCategory set
const both = normalizeAthleteProfile({
  athleteId: 't4',
  label: 'Both axes',
  discipline: 'singles',
  jurisdiction: 'deu',
  domesticLevel: 'novice-u10',
  isuCategory: 'junior',
  roster: baseRoster,
})
const bothPcs = resolvePcsBaseline(both, 'short')
assert(bothPcs.composition === 6.75, 'isu category wins over domestic novice-u10')
assert(bothPcs.jurisdiction === 'isu', 'resolved jurisdiction isu')

// Manual override
const manual = normalizeAthleteProfile({
  athleteId: 't5',
  label: 'Manual',
  discipline: 'singles',
  ageGroup: 'junior',
  roster: baseRoster,
  pcsBaseline: { composition: 8, presentation: 7.5, skatingSkills: 8 },
})
const manualPcs = resolvePcsBaseline(manual, 'short')
assert(manualPcs.source === 'manual', 'full manual override')

// Unset — no axes
const empty = normalizeAthleteProfile({
  athleteId: 't6',
  label: 'Empty',
  discipline: 'singles',
  roster: baseRoster,
})
const emptyPcs = resolvePcsBaseline(empty, 'short')
assert(emptyPcs.source === 'unset', 'no axes → unset')
assert(emptyPcs.composition === 0, 'unset composition zero')

// Glide from catalogue
const level = resolveAthleteLevel(
  normalizeAthleteProfile({
    athleteId: 't7',
    label: 'Glide',
    discipline: 'singles',
    isuCategory: 'advanced-novice',
    roster: baseRoster,
  }),
)
assert(level?.glideSpeedMps === 4.5, 'advanced novice glide')

const isuOverridesLegacyPreset = normalizeAthleteProfile({
  athleteId: 't7b',
  label: 'ISU + legacy preset',
  discipline: 'singles',
  isuCategory: 'intermediate-novice',
  planning: { glideSpeedPreset: 'novice' },
  roster: baseRoster,
})
assert(
  resolveGlideSpeedMps(isuOverridesLegacyPreset) === 4.2,
  'isu category wins over legacy glide preset',
)

const noJurisdiction = normalizeAthleteProfile({
  athleteId: 't8',
  label: 'No jurisdiction',
  discipline: 'singles',
  roster: baseRoster,
})
assert(levelsForAthlete(noJurisdiction).length === 0, 'no domestic levels without jurisdiction')

const deuIds = listLevelsForJurisdiction('deu').map((l) => l.id)
assert(deuIds.includes('novice-u8'), 'deu novice-u8')
assert(deuIds.includes('advanced-novice'), 'deu advanced-novice')
assert(!deuIds.includes('grundstufe'), 'no hallucinated grundstufe')

assert(
  resolveComplianceCategory(
    normalizeAthleteProfile({
      athleteId: 'c1',
      label: 'DEU junior',
      discipline: 'singles',
      jurisdiction: 'deu',
      domesticLevel: 'juniorenklasse',
      roster: baseRoster,
    }),
  ) === 'junior',
  'deu juniorenklasse → junior compliance',
)
assert(
  resolveComplianceCategory(
    normalizeAthleteProfile({
      athleteId: 'c2',
      label: 'ISU junior',
      discipline: 'singles',
      isuCategory: 'junior',
      roster: baseRoster,
    }),
  ) === 'junior',
  'isu category junior',
)
assert(
  resolveComplianceCategory(
    normalizeAthleteProfile({
      athleteId: 'c2b',
      label: 'ISU basic novice',
      discipline: 'singles',
      isuCategory: 'basic-novice',
      roster: baseRoster,
    }),
  ) === 'basic-novice',
  'isu category basic-novice',
)
assert(
  resolveComplianceCategory(
    normalizeAthleteProfile({
      athleteId: 'c3',
      label: 'DEU u10',
      discipline: 'singles',
      jurisdiction: 'deu',
      domesticLevel: 'novice-u10',
      roster: baseRoster,
    }),
  ) === null,
  'deu novice-u10 has no compliance profile yet',
)
assert(
  resolveComplianceCategory(
    normalizeAthleteProfile({
      athleteId: 'c4',
      label: 'USFS grassroots',
      discipline: 'singles',
      jurisdiction: 'usfs',
      domesticLevel: 'grassroots',
      roster: baseRoster,
    }),
  ) === 'grassroots',
  'usfs grassroots compliance id',
)

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
