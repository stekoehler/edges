/**
 * Athlete-strip handoff bug batch — PCS transport/fallback chain + ghost athleteId clearing.
 *
 * Regression: opening a program with its athlete stripped used to show PCS = 0 (baseline
 * collapsed to zero with no athlete) and left a dangling meta.athleteId pointing at nothing.
 * Run: npx vite-node scripts/pcs-athlete-strip-test.ts
 */
import { resolveProgramPcsBaseline, resolvePcsBaseline } from '../src/lib/studio/ageGroupResolver'
import { packProgram, unpackPackage } from '../src/lib/package/edges'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0
function check(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`[FAIL]: ${msg}`)
    failed++
  }
}

const baseRoster = { jumps: [], spins: [], steps: [] }

const athlete = normalizeAthleteProfile({
  athleteId: 'ath-1',
  label: 'Test Skater',
  discipline: 'singles',
  isuCategory: 'junior',
  roster: baseRoster,
})

function makeDoc(overrides: Partial<ProgramDocument> = {}): ProgramDocument {
  return {
    formatVersion: '0.4',
    discipline: 'singles',
    segment: 'short',
    rink: { standard: 'isu', units: 'm', origin: 'center' },
    music: { durationSec: 150 },
    events: [],
    ...overrides,
  }
}

// --- resolveProgramPcsBaseline fallback chain -----------------------------

const withAthlete = resolveProgramPcsBaseline(makeDoc(), athlete)
const direct = resolvePcsBaseline(athlete, 'short')
check(
  withAthlete.composition === direct.composition && withAthlete.source === direct.source,
  'live athlete: matches resolvePcsBaseline exactly (no regression)',
)

const transportedDoc = makeDoc({
  meta: {
    pcs: {
      composition: 6.5,
      presentation: 6.75,
      skatingSkills: 7.0,
      segmentFactor: 1.0,
      sourceAthleteId: 'ath-1',
    },
  },
})
const transported = resolveProgramPcsBaseline(transportedDoc, null)
check(transported.source === 'transported', 'no athlete + transported snapshot: source is transported')
check(transported.composition === 6.5 && transported.skatingSkills === 7.0, 'transported: values carried through, not zeroed')

const categoryOnlyDoc = makeDoc({ competition: { category: 'junior' } })
const complianceDefault = resolveProgramPcsBaseline(categoryOnlyDoc, null)
check(complianceDefault.source === 'compliance-default', 'no athlete, no transport, doc has category: compliance-default')
check(complianceDefault.composition > 0, 'compliance-default: not silently zero when a category is known')
check(
  complianceDefault.composition === direct.composition,
  'compliance-default matches the same junior preset a junior athlete would resolve to',
)

const bareDoc = makeDoc()
const unset = resolveProgramPcsBaseline(bareDoc, null)
check(unset.source === 'unset' && unset.composition === 0, 'nothing at all: still unset/zero (no fabricated number)')

// --- packProgram: PCS transport + ghost athleteId clearing ----------------

const embedded = await packProgram(makeDoc(), { embedAthlete: true, athleteProfile: athlete })
const embeddedOut = await unpackPackage(embedded)
check(
  embeddedOut.program.meta?.pcs?.composition === direct.composition,
  'packProgram (embed athlete): PCS snapshot stamped on export',
)
check(embeddedOut.program.meta?.athleteId === 'ath-1', 'packProgram (embed athlete): athleteId present')

// Deliberate share-export strip: coach explicitly chose "don't include athlete" — dropAthleteLink
// must be set explicitly by that flow (shareExport.ts), never inferred from a missing profile.
const strippedSource = makeDoc({ meta: { athleteId: 'ath-1', skater: 'Test Skater' } })
const stripped = await packProgram(strippedSource, {
  embedAthlete: false,
  athleteProfile: null,
  dropAthleteLink: true,
})
const strippedOut = await unpackPackage(stripped)
check(strippedOut.program.meta?.athleteId === undefined, 'packProgram (deliberate share strip): ghost athleteId cleared')

// Local no-embed save WITH a resolved profile (simulates autosave — never strips the link).
const localSave = await packProgram(makeDoc({ meta: { athleteId: 'ath-1' } }), {
  embedAthlete: false,
  athleteProfile: athlete,
})
const localSaveOut = await unpackPackage(localSave)
check(
  localSaveOut.program.meta?.athleteId === 'ath-1',
  'packProgram (local no-embed autosave, profile resolved): athleteId NOT cleared — link preserved',
)
check(
  localSaveOut.program.meta?.pcs?.composition === direct.composition,
  'packProgram (local no-embed autosave): PCS still transported even without embedding identity',
)

// The actual bug: local no-embed autosave where this browser's dictionary just doesn't have
// the linked athlete cached (fresh machine, another coach's file, cleared localStorage) — NOT
// a deliberate strip. Must NEVER delete meta.athleteId, unlike the deliberate-strip case above.
const coldCacheSave = await packProgram(makeDoc({ meta: { athleteId: 'ath-1' } }), {
  embedAthlete: false,
  athleteProfile: null,
})
const coldCacheOut = await unpackPackage(coldCacheSave)
check(
  coldCacheOut.program.meta?.athleteId === 'ath-1',
  'packProgram (local autosave, athlete not cached on this machine): athleteId NOT cleared',
)

if (failed) {
  console.error(`[ERROR]: pcs-athlete-strip-test failed (${failed})`)
  process.exit(1)
}
console.log('[SUCCESS]: pcs-athlete-strip-test passed')
