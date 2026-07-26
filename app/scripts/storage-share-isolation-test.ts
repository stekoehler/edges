/**
 * Share export must not write through to the bound FSAA file (Stage 6).
 * Run: npx vite-node scripts/storage-share-isolation-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

function main() {
  const shareSrc = readFileSync(
    resolve('src/lib/studio/shareExport.ts'),
    'utf8',
  )
  check('shareExport does not import writeThrough', !shareSrc.includes('writeThrough'))
  check('shareExport does not import writePackageAtomically', !shareSrc.includes('writePackageAtomically'))
  check('shareExport uses prepareProgramExport only', shareSrc.includes('prepareProgramExport'))

  const programMenuSrc = readFileSync(
    resolve('src/lib/components/studio/ProgramMenu.svelte'),
    'utf8',
  )
  check('ProgramMenu uses runShareExport', programMenuSrc.includes('runShareExport'))

  if (failed) {
    console.error(`[ERROR]: ${failed} assertion(s) failed`)
    process.exit(1)
  }
  console.log('[SUCCESS]: storage-share-isolation-test passed')
}

main()
