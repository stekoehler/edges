/**
 * Library manifest stamp — friendly ruleset labels + compliance glance fields.
 * Run: npx vite-node scripts/library-manifest-stamp-test.ts
 */

import { buildLibraryStamp } from '../src/lib/package/libraryStamp'
import { buildManifestFromProgram } from '../src/lib/package/buildManifest'
import { friendlyRequirementsProfileLabel } from '../src/lib/studio/profileLabels'
import { createBlankProgram } from '../src/lib/package/programFactory'
import { DEFAULT_COMPETITION_SEASON } from '../src/lib/studio/rulesetResolver'

let failed = 0

function check(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const program = createBlankProgram({
  category: 'junior',
  gender: 'female',
  segment: 'short',
  season: DEFAULT_COMPETITION_SEASON,
  syncDuration: false,
})
program.events = [
  {
    id: 'e1',
    kind: 'element',
    time: { startSec: 0, durationSec: 2 },
    element: { code: '3Lz', type: 'jump' },
  },
]

const profileId = program.ruleset?.id ?? ''
const friendly = friendlyRequirementsProfileLabel(profileId)
check('friendly label is non-technical', Boolean(friendly && !friendly.includes('isu.singles')))

const stamp = buildLibraryStamp(program)
check('deferred when elements unplaced', stamp.complianceStatus === 'deferred')
check('ruleset label matches friendly label', stamp.rulesetLabel === friendly)

const manifest = buildManifestFromProgram(program)
check('manifest includes library block', Boolean(manifest.library?.rulesetLabel))

if (failed) {
  console.error(`[ERROR]: ${failed} assertion(s) failed`)
  process.exit(1)
}
console.log('[SUCCESS]: library-manifest-stamp-test passed')
