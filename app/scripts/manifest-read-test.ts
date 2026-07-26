/**
 * Manifest-only read path — vault listing without program.json parse.
 * Run: npx vite-node scripts/manifest-read-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { packProgram } from '../src/lib/package/edges'
import { readManifestFromPackage } from '../src/lib/package/readManifest'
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
program.documentId = '11111111-1111-4111-8111-111111111111'

const zip = await packProgram(program, { embedAudio: false })
const { manifest, needsFullParse } = readManifestFromPackage(zip)

check('reads documentId', manifest.program.documentId === program.documentId)
check('reads skater', manifest.program.skater === program.meta?.skater)
check('reads season', manifest.program.season === program.competition?.season)
check('needsFullParse false when mirrors present', needsFullParse === false)
check('library stamp present after pack', Boolean(manifest.library?.stampedAt))

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: manifest-read-test passed')
