/**
 * Manifest identity fields — createdBy, lastModifiedBy, writerAppVersion (WP-02 inc 4).
 * Run: npx vite-node scripts/manifest-identity-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { APP_VERSION } from '../src/lib/package/formatVersion'
import { getLocalAuthorMarker } from '../src/lib/package/localAuthor'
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
const marker = getLocalAuthorMarker()

const zip1 = await packProgram(program, { embedAudio: false })
const first = await unpackPackage(zip1)
check('first pack stamps createdBy', first.manifest.createdBy === marker)
check('first pack stamps lastModifiedBy', first.manifest.lastModifiedBy === marker)
check('first pack stamps writerAppVersion', first.manifest.writerAppVersion === APP_VERSION)
check('createdBy uses local prefix', first.manifest.createdBy?.startsWith('local:') === true)

const zip2 = await packProgram(first.program, {
  embedAudio: false,
  createdBy: first.manifest.createdBy,
})
const second = await unpackPackage(zip2)
check('re-export preserves createdBy', second.manifest.createdBy === first.manifest.createdBy)
check('re-export updates lastModifiedBy', second.manifest.lastModifiedBy === marker)
check('re-export keeps writerAppVersion', second.manifest.writerAppVersion === APP_VERSION)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: manifest-identity-test passed')
