/**
 * Rinkside file picker — iOS-safe accept strings + validation.
 * Run: npx vite-node scripts/rinkside-file-pick-test.ts
 */

import {
  validateAppearanceFile,
  validateProgramFile,
} from '../src/rinkside/rinksideFilePick'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function file(name: string, type = ''): File {
  return new File(['x'], name, { type })
}

check('accepts .edges', validateProgramFile(file('program.edges')) === null)
check('rejects .pdf', validateProgramFile(file('x.pdf')) !== null)

check('accepts settings json', validateAppearanceFile(file('coach.json', 'application/json')) === null)
check('accepts edges-settings', validateAppearanceFile(file('x.edges-settings')) === null)
check('rejects .edges program', validateAppearanceFile(file('p.edges')) !== null)

if (failed) {
  console.error(`[ERROR]: ${failed} rinkside file-pick test(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: rinkside file-pick tests passed')
