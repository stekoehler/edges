/**
 * Athlete profile round-trip in .edges (WP-02 inc 5).
 * Run: npx vite-node scripts/athlete-pack-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { get } from 'svelte/store'
import { athleteProfile, importAthleteProfile } from '../src/lib/document/domains/athleteStore'
import { packProgram, prepareProgramExport, unpackPackage } from '../src/lib/package/edges'
import { normalizeLoadedProgram } from '../src/lib/package/normalizeProgram'
import type { AthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

const programPath = resolve(
  import.meta.dirname,
  '../../data/fixtures/example.junior-ladies-sp.json',
)
const athletePath = resolve(import.meta.dirname, '../../data/fixtures/athlete.example.json')

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const rawProgram = JSON.parse(readFileSync(programPath, 'utf-8')) as ProgramDocument
const program = normalizeLoadedProgram(rawProgram).program
const athlete = JSON.parse(readFileSync(athletePath, 'utf-8')) as AthleteProfile

const embedded = await packProgram(program, {
  embedAudio: false,
  embedAthlete: true,
  athleteProfile: athlete,
})
const withAthlete = await unpackPackage(embedded)
check('unpack includes athleteProfile', withAthlete.athleteProfile?.athleteId === athlete.athleteId)
check('program.meta.athleteId stamped', withAthlete.program.meta?.athleteId === athlete.athleteId)
check('manifest.athlete summary', withAthlete.manifest.athlete?.athleteId === athlete.athleteId)

const reference = await prepareProgramExport(program, { embedAthlete: false, athleteProfile: athlete })
const refOpened = await unpackPackage(reference)
check('reference export omits athlete', refOpened.athleteProfile === undefined)
check('reference export omits manifest.athlete', refOpened.manifest.athlete === undefined)

importAthleteProfile(athlete)
check('import sets profile in memory', get(athleteProfile)?.athleteId === athlete.athleteId)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: athlete-pack-test passed')
