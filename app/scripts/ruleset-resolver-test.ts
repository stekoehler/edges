/**
 * Ruleset resolver — auto-match + manual profile pick.
 * Run: npx vite-node scripts/ruleset-resolver-test.ts
 */
import {
  DEFAULT_COMPETITION_SEASON,
  deriveRulesetProfile,
  inferSeasonFromProfileRef,
  legacyCompetitionDefaultsPatch,
  listProfileIdsForDiscipline,
  profileGenderFromProgram,
  programGenderOptions,
  readProgramContext,
  readStoredProgramGender,
  syncDocumentRuleset,
  applyProgramContextPatch,
} from '../src/lib/studio/rulesetResolver'
import { normalizeLoadedProgram } from '../src/lib/package/normalizeProgram'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import { createBlankProgram, blankProgramOptionsFromAthlete } from '../src/lib/package/programFactory'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL] ${msg}`)
    failed++
  }
}

const sp = createBlankProgram({
  category: 'junior',
  gender: 'female',
  segment: 'short',
  season: DEFAULT_COMPETITION_SEASON,
  syncDuration: false,
})

assert(sp.segment === 'short', 'blank program segment short')
assert(sp.competition?.season === DEFAULT_COMPETITION_SEASON, 'competition season')
assert(sp.ruleset?.mode === 'auto', 'auto ruleset mode')
assert(
  sp.ruleset?.id === `isu.singles.${DEFAULT_COMPETITION_SEASON}.junior.ladies.sp`,
  `derived SP profile id, got ${sp.ruleset?.id}`,
)

const derived = deriveRulesetProfile(readProgramContext(sp))
assert(
  derived?.id === `isu.singles.${DEFAULT_COMPETITION_SEASON}.junior.ladies.sp`,
  'deriveRulesetProfile matches',
)

const fsAttempt = applyProgramContextPatch(sp, {
  segment: 'free',
  category: 'junior',
  gender: 'female',
  syncDuration: false,
})
const syncedFs = syncDocumentRuleset(fsAttempt)
assert(
  syncedFs.ruleset?.id === `isu.singles.${DEFAULT_COMPETITION_SEASON}.junior.ladies.fs`,
  'FS profile resolves for junior ladies',
)

const manual = applyProgramContextPatch(sp, {
  rulesetMode: 'manual',
  rulesetId: `isu.singles.${DEFAULT_COMPETITION_SEASON}.junior.ladies.sp`,
  syncDuration: false,
})
assert(manual.ruleset?.mode === 'manual', 'manual mode preserved')

const pairs = applyProgramContextPatch(sp, { discipline: 'pairs', syncDuration: false })
assert(pairs.competition?.gender === 'mixed', 'discipline pairs sets gender mixed')
assert(readProgramContext(pairs).gender === 'pairs', 'pairs profile gender axis')

assert(programGenderOptions('singles').join() === 'female,male', 'singles gender options')
assert(programGenderOptions('pairs').join() === 'mixed', 'pairs gender locked mixed')

const singlesIds = listProfileIdsForDiscipline('singles')
const pairsIds = listProfileIdsForDiscipline('pairs')
assert(singlesIds.every((id) => id.includes('.singles.')), 'singles profile filter')
assert(pairsIds.every((id) => id.includes('.pairs.')), 'pairs profile filter')
assert(!singlesIds.some((id) => pairsIds.includes(id)), 'discipline filters disjoint')

assert(
  profileGenderFromProgram('singles', 'male') === 'men',
  'male maps to men profile axis',
)
assert(
  readStoredProgramGender('singles', 'ladies') === 'female',
  'legacy ladies migrates to female',
)
assert(
  pairs.ruleset?.id === `isu.pairs.${DEFAULT_COMPETITION_SEASON}.junior.pairs.sp`,
  'pairs SP profile resolves',
)

const deuJunior = blankProgramOptionsFromAthlete(
  normalizeAthleteProfile({
    athleteId: 'rj',
    label: 'DEU junior',
    discipline: 'singles',
    jurisdiction: 'deu',
    domesticLevel: 'juniorenklasse',
    roster: { jumps: [], spins: [], steps: [] },
  }),
)
assert(deuJunior.category === 'junior', 'blank program category from deu juniorenklasse')

const intermediate = syncDocumentRuleset(
  applyProgramContextPatch(sp, {
    category: 'intermediate-novice',
    segment: 'short',
    syncDuration: false,
  }),
)
assert(intermediate.segment === 'free', 'intermediate novice coerces segment to free')
assert(
  intermediate.ruleset?.id ===
    `isu.singles.${DEFAULT_COMPETITION_SEASON}.intermediate-novice.ladies.fs`,
  `intermediate novice FS profile resolves, got ${intermediate.ruleset?.id}`,
)

// music.durationSec: syncs to the new profile's target before real audio is attached (fair
// game — nothing on the ice yet to disturb), but must never move once audioRef is set, even
// when the caller doesn't explicitly opt out via syncDuration: false.
const noMusicBase: ProgramDocument = {
  ...structuredClone(sp),
  segment: 'free',
  competition: { ...sp.competition, category: 'basic-novice' },
  music: { ...sp.music, durationSec: 150, audioRef: undefined },
}
const noMusicSwitch = applyProgramContextPatch(noMusicBase, { category: 'junior' })
assert(
  noMusicSwitch.music.durationSec === 210,
  `duration syncs to new target before music is attached, got ${noMusicSwitch.music.durationSec}`,
)

const attachedMusicBase: ProgramDocument = {
  ...structuredClone(noMusicBase),
  music: { ...noMusicBase.music, audioRef: 'blob:fake-audio-ref' },
}
const attachedMusicSwitch = applyProgramContextPatch(attachedMusicBase, { category: 'junior' })
assert(
  attachedMusicSwitch.music.durationSec === 150,
  `duration stays put once audio is attached, got ${attachedMusicSwitch.music.durationSec}`,
)
assert(
  attachedMusicSwitch.competition?.category === 'junior',
  'category itself still updates even though duration is protected',
)

assert(
  inferSeasonFromProfileRef('isu.singles.2025-26.junior.ladies.sp') === '2025-26',
  'infer season from profile id',
)
assert(
  inferSeasonFromProfileRef('isu.comm2701.sov.2025-26') === '2025-26',
  'infer season from sov table id',
)

const legacy02: ProgramDocument = {
  ...structuredClone(sp),
  formatVersion: '0.2',
  competition: undefined,
  ruleset: {
    id: 'isu.singles.2025-26.junior.ladies.sp',
    sovTableId: 'isu.comm2701.sov.2025-26',
  },
}
const legacyPatch = legacyCompetitionDefaultsPatch(legacy02)
assert(legacyPatch.season === '2025-26', 'legacy patch infers season from pinned profile')
assert(legacyPatch.rulesetMode === 'manual', 'legacy patch preserves pin via manual mode')

const migratedLegacy = normalizeLoadedProgram(legacy02).program
assert(
  migratedLegacy.ruleset?.id === 'isu.singles.2025-26.junior.ladies.sp',
  'normalize keeps legacy pinned ruleset id',
)
assert(migratedLegacy.competition?.season === '2025-26', 'normalize stamps inferred season')

if (failed > 0) process.exit(1)
process.stdout.write(JSON.stringify({ ok: true }) + '\n')
