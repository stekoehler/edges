/**
 * Package notice — surfaces newer-format warnings on load (WP-02 inc 6).
 * Run: npx vite-node scripts/package-notice-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { get } from 'svelte/store'

import { program, setPackage } from '../src/lib/document/core'
import { CURRENT_PROGRAM_FORMAT_VERSION, PACKAGE_VERSION } from '../src/lib/package/formatVersion'
import { packageNotice } from '../src/lib/package/packageNotice'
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

const base = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

setPackage(
  {
    manifest: {
      packageVersion: PACKAGE_VERSION,
      format: 'edges',
      createdUtc: '2026-01-01T00:00:00Z',
      program: {
        filename: 'program.json',
        formatVersion: '0.5',
        title: base.meta?.title,
      },
      assets: [],
    },
    program: { ...structuredClone(base), formatVersion: '0.5' },
    audioBlob: null,
    warnings: [
      'This file was saved with a newer EDGES version (format 0.5). Some details may not appear.',
    ],
  },
  { checkpointLabel: false },
)
check('packageNotice set on newer format', get(packageNotice)?.includes('newer EDGES') === true)
check('program keeps newer formatVersion', get(program)?.formatVersion === '0.5')

const current = structuredClone(base)
current.formatVersion = CURRENT_PROGRAM_FORMAT_VERSION
setPackage(
  {
    manifest: {
      packageVersion: PACKAGE_VERSION,
      format: 'edges',
      createdUtc: '2026-01-01T00:00:00Z',
      program: {
        filename: 'program.json',
        formatVersion: CURRENT_PROGRAM_FORMAT_VERSION,
      },
      assets: [],
    },
    program: current,
    audioBlob: null,
  },
  { checkpointLabel: false },
)
check('packageNotice cleared on current format', get(packageNotice) === null)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: package-notice-test passed')
