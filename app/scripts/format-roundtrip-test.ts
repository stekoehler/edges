/**
 * WP-02 format round-trip — end-to-end pack/unpack/migration matrix.
 * Run: npx vite-node scripts/format-roundtrip-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { createBlankProgram } from '../src/lib/package/programFactory'
import {
  APP_VERSION,
  CURRENT_PROGRAM_FORMAT_VERSION,
} from '../src/lib/package/formatVersion'
import { normalizeLoadedProgram } from '../src/lib/package/normalizeProgram'
import { getLocalAuthorMarker } from '../src/lib/package/localAuthor'
import { packProgram, unpackPackage } from '../src/lib/package/edges'
import type { AthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

const fixture02 = resolve(
  import.meta.dirname,
  '../../data/fixtures/example.junior-ladies-sp.json',
)
const fixture03 = resolve(import.meta.dirname, '../../data/fixtures/pairs_test.json')
const athleteFixture = resolve(import.meta.dirname, '../../data/fixtures/athlete.example.json')

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

async function roundTrip(
  label: string,
  program: ProgramDocument,
  packOpts?: Parameters<typeof packProgram>[1],
) {
  const norm = normalizeLoadedProgram(program)
  const zip = await packProgram(norm.program, packOpts)
  const opened = await unpackPackage(zip)
  return { norm, opened, zip }
}

// --- 0.2 fixture: migrate on load, preserve notes, manifest mirrors ---
const raw02 = JSON.parse(readFileSync(fixture02, 'utf-8')) as ProgramDocument
check('disk fixture remains 0.2', raw02.formatVersion === '0.2')

const rt02 = await roundTrip('0.2', raw02, { embedAudio: false })
check('0.2 migrates on load', rt02.opened.program.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION)
check('0.2 documentId assigned', Boolean(rt02.opened.program.documentId))
check(
  '0.2 meta.notes preserved',
  rt02.opened.program.meta?.notes === raw02.meta?.notes,
)
check('0.2 manifest mirrors skater', rt02.opened.manifest.program.skater === raw02.meta?.skater)
check('0.2 manifest mirrors documentId', rt02.opened.manifest.program.documentId === rt02.opened.program.documentId)
check('0.2 identity stamped', rt02.opened.manifest.writerAppVersion === APP_VERSION)
check('0.2 createdBy local', rt02.opened.manifest.createdBy === getLocalAuthorMarker())

// --- 0.3 pairs: partnering layer survives ---
const raw03 = JSON.parse(readFileSync(fixture03, 'utf-8')) as ProgramDocument
const rt03 = await roundTrip('0.3 pairs', raw03, { embedAudio: false })
check('0.3 pairs migrates', rt03.opened.program.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION)
check('0.3 pairs discipline', rt03.opened.program.discipline === 'pairs')
check(
  '0.3 partnering preserved',
  Boolean(
    (rt03.opened.program.events as Array<{ partnering?: unknown }>).some(
      (e) => e.partnering,
    ),
  ),
)

// --- New program: documentId at creation ---
const blank = createBlankProgram({ title: 'Round-trip blank' })
check('blank has documentId', Boolean(blank.documentId))
const rtBlank = await roundTrip('blank', blank, { embedAudio: false })
check('blank manifest title', rtBlank.opened.manifest.program.title === 'Round-trip blank')

// --- Newer-than-app (0.5): warn, no upgrade, unknown fields survive save ---
const future = {
  ...structuredClone(raw02),
  formatVersion: '0.5',
  futureFeature: { experimental: true },
} as ProgramDocument & { futureFeature: { experimental: boolean } }
const normFuture = normalizeLoadedProgram(future)
check('0.5 warns on load', normFuture.warnings.some((w) => w.includes('newer EDGES')))
check('0.5 not upgraded on load', normFuture.program.formatVersion === '0.5')

const zipFuture = await packProgram(normFuture.program, { embedAudio: false })
const openedFuture = await unpackPackage(zipFuture)
check('0.5 survives pack/unpack', openedFuture.program.formatVersion === '0.5')
check(
  '0.5 unknown field preserved',
  (openedFuture.program as typeof future).futureFeature?.experimental === true,
)

// Re-export preserves createdBy
const zipFuture2 = await packProgram(openedFuture.program, {
  embedAudio: false,
  createdBy: openedFuture.manifest.createdBy,
})
const openedFuture2 = await unpackPackage(zipFuture2)
check(
  're-export preserves createdBy',
  openedFuture2.manifest.createdBy === openedFuture.manifest.createdBy,
)

// --- Athlete embed ---
const athlete = JSON.parse(readFileSync(athleteFixture, 'utf-8')) as AthleteProfile
const rtAthlete = await roundTrip('athlete', rt02.norm.program, {
  embedAudio: false,
  embedAthlete: true,
  athleteProfile: athlete,
})
check('athlete.json round-trip', rtAthlete.opened.athleteProfile?.athleteId === athlete.athleteId)
check(
  'program.meta.athleteId',
  rtAthlete.opened.program.meta?.athleteId === athlete.athleteId,
)
check('manifest.athlete summary', rtAthlete.opened.manifest.athlete?.athleteId === athlete.athleteId)

// --- ruleset.overlay round-trip (WP-G) ---
const overlayFixture = resolve(
  import.meta.dirname,
  '../../data/fixtures/compliance/overlay.no-spin-features.json',
)
const overlay = JSON.parse(readFileSync(overlayFixture, 'utf-8'))
const withOverlay = structuredClone(rt02.norm.program)
withOverlay.ruleset = { ...withOverlay.ruleset, overlay }
const rtOverlay = await roundTrip('overlay', withOverlay, { embedAudio: false })
check(
  'ruleset.overlay preserved',
  rtOverlay.opened.program.ruleset?.overlay?.id === overlay.id,
)
check(
  'ruleset.overlay constraints preserved',
  rtOverlay.opened.program.ruleset?.overlay?.constraints?.length === overlay.constraints.length,
)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: format-roundtrip-test passed')
