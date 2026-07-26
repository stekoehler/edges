/**
 * Athlete label ↔ program.meta.skater sync helpers.
 * Run: npx vite-node scripts/athlete-meta-sync-test.ts
 */

import {
  applyAthleteMetaToProgram,
  isPlaceholderSkater,
} from '../src/lib/package/athletePack'
import { packProgram } from '../src/lib/package/edges'
import type { AthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

check('placeholder sentinel', isPlaceholderSkater('[skater]'))
check('blank is placeholder', isPlaceholderSkater('  '))
check('real name is not placeholder', !isPlaceholderSkater('Nora'))

const program: ProgramDocument = {
  formatVersion: '0.4',
  meta: { title: 'Test', skater: '[skater]' },
  discipline: 'singles',
  segment: 'free',
  competition: { category: 'junior', gender: 'women', season: '2026-27' },
  ruleset: { mode: 'auto', id: 'isu-2026-27-junior-women-free' },
  rink: { standard: 'iso_60x30', units: 'meters', origin: 'center' },
  music: { durationSec: 150 },
  events: [],
}

const profile: AthleteProfile = {
  athleteId: 'test',
  label: 'Nora',
  discipline: 'singles',
  roster: { jumps: [], spins: [], steps: [] },
}

const packed = applyAthleteMetaToProgram(program, profile)
check('embed path replaces placeholder skater', packed.meta?.skater === 'Nora')
check('embed path keeps real skater', applyAthleteMetaToProgram(
  { ...program, meta: { ...program.meta, skater: 'Existing' } },
  profile,
).meta?.skater === 'Existing')

const referencePack = await packProgram(program, {
  embedAudio: false,
  embedAthlete: false,
  athleteProfile: profile,
})
const { readManifestFromPackage } = await import('../src/lib/package/readManifest')
const { manifest } = readManifestFromPackage(referencePack)
check('reference pack does not stamp skater', manifest.program.skater === '[skater]')

const embeddedPack = await packProgram(program, {
  embedAudio: false,
  embedAthlete: true,
  athleteProfile: profile,
})
const embedded = readManifestFromPackage(embeddedPack)
check('embedded pack stamps skater', embedded.manifest.program.skater === 'Nora')

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: athlete-meta-sync-test passed')
