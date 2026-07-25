/**
 * Program normalize — migration, documentId, newer-format warnings (WP-02).
 * Run: npx vite-node scripts/format-normalize-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { packProgram, unpackPackage } from '../src/lib/package/edges'
import { CURRENT_PROGRAM_FORMAT_VERSION } from '../src/lib/package/formatVersion'
import { normalizeLoadedProgram } from '../src/lib/package/normalizeProgram'
import type { ProgramDocument } from '../src/lib/types'

const fixture02 = resolve(
  import.meta.dirname,
  '../../data/fixtures/example.junior-ladies-sp.json',
)
const fixture03 = resolve(import.meta.dirname, '../../data/fixtures/pairs_test.json')

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const raw02 = JSON.parse(readFileSync(fixture02, 'utf-8')) as ProgramDocument
check('fixture stays 0.2 on disk', raw02.formatVersion === '0.2')

const norm02 = normalizeLoadedProgram(raw02)
check('0.2 migrates to current format', norm02.program.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION)
check('0.2 assigns documentId', Boolean(norm02.program.documentId))
check('0.2 preserves meta.notes', norm02.program.meta?.notes === raw02.meta?.notes)
check('0.2 event count unchanged', norm02.program.events.length === raw02.events.length)
check('0.2 no warning', norm02.warnings.length === 0)
check('0.2 preserves pinned ruleset id', norm02.program.ruleset?.id === raw02.ruleset?.id)
check(
  '0.2 infers season from pinned ruleset',
  norm02.program.competition?.season === '2025-26',
)
check('0.2 stamps manual mode for legacy pin', norm02.program.ruleset?.mode === 'manual')

const raw03 = JSON.parse(readFileSync(fixture03, 'utf-8')) as ProgramDocument
const norm03 = normalizeLoadedProgram(raw03)
check('0.3 migrates to current format', norm03.program.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION)
check('0.3 pairs discipline preserved', norm03.program.discipline === 'pairs')

const newer: ProgramDocument = {
  ...structuredClone(raw02),
  formatVersion: '0.5',
  meta: { ...raw02.meta, title: 'Future format' },
}
const normNewer = normalizeLoadedProgram(newer)
check('0.5 keeps formatVersion', normNewer.program.formatVersion === '0.5')
check('0.5 warns', normNewer.warnings.some((w) => w.includes('newer EDGES')))
check('0.5 still assigns documentId', Boolean(normNewer.program.documentId))

const zip = await packProgram(norm02.program)
const reopened = await unpackPackage(zip)
check('round-trip keeps documentId', reopened.program.documentId === norm02.program.documentId)
check(
  'round-trip keeps formatVersion',
  reopened.program.formatVersion === CURRENT_PROGRAM_FORMAT_VERSION,
)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: format-normalize-test passed')
