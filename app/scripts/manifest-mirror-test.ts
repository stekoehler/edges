/**
 * Manifest mirrors — pack without parsing program.json for listing fields (WP-02 inc 3).
 * Run: npx vite-node scripts/manifest-mirror-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { buildManifestFromProgram } from '../src/lib/package/buildManifest'
import { packProgram, unpackPackage } from '../src/lib/package/edges'
import { normalizeLoadedProgram } from '../src/lib/package/normalizeProgram'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(
  import.meta.dirname,
  '../../data/fixtures/example.junior-ladies-sp.json',
)

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const raw = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument
const program = normalizeLoadedProgram(raw).program
program.meta = { ...program.meta, athleteId: 'test-athlete-id' }

const manifest = buildManifestFromProgram(program)
check('manifest mirrors documentId', manifest.program.documentId === program.documentId)
check('manifest mirrors title', manifest.program.title === program.meta?.title)
check('manifest mirrors skater', manifest.program.skater === program.meta?.skater)
check('manifest mirrors season', manifest.program.season === program.competition?.season)
check('manifest mirrors athleteId', manifest.program.athleteId === 'test-athlete-id')

const zip = await packProgram(program, { embedAudio: false })
const { manifest: packedManifest } = await unpackPackage(zip)
check('packed manifest mirrors documentId', packedManifest.program.documentId === program.documentId)
check('packed manifest mirrors skater', packedManifest.program.skater === program.meta?.skater)
check('packed manifest mirrors season', packedManifest.program.season === program.competition?.season)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: manifest-mirror-test passed')
