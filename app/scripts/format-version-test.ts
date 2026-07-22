/**
 * Format version SOT — TS reads data/format/version.json.
 * Run: npx vite-node scripts/format-version-test.ts
 */

import versionJson from '@data/format/version.json'
import {
  APP_VERSION,
  CURRENT_PROGRAM_FORMAT_VERSION,
  EXPORTED_BY_APP,
  PACKAGE_VERSION,
} from '../src/lib/package/formatVersion'
import { createBlankProgram } from '../src/lib/package/programFactory'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

check('PACKAGE_VERSION matches JSON', PACKAGE_VERSION === versionJson.packageVersion)
check(
  'CURRENT_PROGRAM_FORMAT_VERSION matches JSON',
  CURRENT_PROGRAM_FORMAT_VERSION === versionJson.programFormatVersion,
)
check('APP_VERSION matches JSON', APP_VERSION === versionJson.appVersion)
check('EXPORTED_BY_APP derived', EXPORTED_BY_APP === `edges-app/${APP_VERSION}`)
check(
  'createBlankProgram uses SOT',
  createBlankProgram().formatVersion === CURRENT_PROGRAM_FORMAT_VERSION,
)

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: format-version-test passed')
