/**
 * WP-G — compliance overlay checker (TypeScript).
 * Run: npx vite-node scripts/compliance-overlay-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { checkCompliance, isCompliant } from '../src/lib/engine/compliance'
import { checkComplianceOverlay } from '../src/lib/engine/complianceOverlay'
import { spinCodeHasFeatures } from '../src/lib/engine/spinFeatures'
import type { ComplianceOverlay, ProgramDocument } from '../src/lib/types'

const ROOT = resolve(import.meta.dirname, '../..')
const FIXTURE = resolve(ROOT, 'data/fixtures/example.junior-ladies-sp.json')
const OVERLAY_NO_FEATURES = JSON.parse(
  readFileSync(resolve(ROOT, 'data/fixtures/compliance/overlay.no-spin-features.json'), 'utf-8'),
) as ComplianceOverlay
const OVERLAY_NO_CHOREO = JSON.parse(
  readFileSync(resolve(ROOT, 'data/fixtures/compliance/overlay.forbidden-choreo.json'), 'utf-8'),
) as ComplianceOverlay

const OVERLAY_MAX_TRIPLE = JSON.parse(
  readFileSync(resolve(ROOT, 'data/fixtures/compliance/overlay.max-triple.json'), 'utf-8'),
) as ComplianceOverlay

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

assert(spinCodeHasFeatures('FSSp4'), 'FSSp4 has features (fly-in)')
assert(spinCodeHasFeatures('CCoSp4'), 'CCoSp4 has features (combo + change foot)')
assert(!spinCodeHasFeatures('LSp4'), 'LSp4 has no overlay features')

const baseDoc = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as ProgramDocument
assert(isCompliant(checkCompliance(baseDoc)), 'JL SP passes base profile without overlay')

const withOverlay: ProgramDocument = {
  ...baseDoc,
  ruleset: { ...baseDoc.ruleset, overlay: OVERLAY_NO_FEATURES },
}
const overlayFindings = checkCompliance(withOverlay).filter((f) => f.source === 'overlay')
const overlayFails = overlayFindings.filter((f) => f.status === 'FAIL')
assert(overlayFails.length >= 2, 'overlay fails on FSSp4 and CCoSp4')
assert(overlayFails.some((f) => f.message.includes('FSSp4')), 'FSSp4 violation message')
assert(overlayFails.some((f) => f.message.includes('CCoSp4')), 'CCoSp4 violation message')
assert(!isCompliant(checkCompliance(withOverlay)), 'JL SP + no-features overlay is non-compliant')

const miniDoc: ProgramDocument = {
  ...baseDoc,
  events: [
    {
      id: 'cq',
      kind: 'element',
      time: { startSec: 0 },
      element: { code: 'ChSq1', type: 'choreo_sequence' },
    },
  ],
}
const forbiddenFindings = checkComplianceOverlay(miniDoc, OVERLAY_NO_CHOREO)
assert(
  forbiddenFindings.some((f) => f.status === 'FAIL' && f.message.includes('ChSq1')),
  'forbidden choreo_sequence fails',
)

const cleanDoc: ProgramDocument = {
  ...miniDoc,
  events: [
    {
      id: 'ss',
      kind: 'element',
      time: { startSec: 0 },
      element: { code: 'StSq3', type: 'step_sequence' },
    },
  ],
}
assert(
  checkComplianceOverlay(cleanDoc, OVERLAY_NO_CHOREO).some((f) => f.status === 'PASS'),
  'no forbidden types passes overlay check',
)

const quadDoc: ProgramDocument = {
  ...baseDoc,
  events: [
    {
      id: 'q',
      kind: 'element',
      time: { startSec: 0 },
      element: { code: '4Lz', type: 'jump' },
    },
  ],
}
const maxTripleFails = checkComplianceOverlay(quadDoc, OVERLAY_MAX_TRIPLE).filter(
  (f) => f.status === 'FAIL',
)
assert(maxTripleFails.some((f) => f.message.includes('4Lz')), 'max triple fails on 4Lz')
assert(
  checkComplianceOverlay(
    {
      ...quadDoc,
      events: [
        {
          id: 't',
          kind: 'element',
          time: { startSec: 0 },
          element: { code: '3Lz', type: 'jump' },
        },
      ],
    },
    OVERLAY_MAX_TRIPLE,
  ).some((f) => f.status === 'PASS'),
  'max triple passes on 3Lz',
)

process.stdout.write(JSON.stringify({ ok: true, overlayFailCount: overlayFails.length }) + '\n')
