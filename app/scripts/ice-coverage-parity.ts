import { readFileSync } from 'node:fs'

import { computeIceCoverage } from '../src/lib/studio/iceCoverage'
import { resolveProfile } from '../src/lib/data/registry'

const path = process.argv[2]
if (!path) {
  console.error('usage: ice-coverage-parity.ts <program.json>')
  process.exit(1)
}

const doc = JSON.parse(readFileSync(path, 'utf8')) as import('../src/lib/types').ProgramDocument
const result = computeIceCoverage(doc.events ?? [], {
  speedMps: 5.5,
  musicDurationSec: doc.music?.durationSec,
  requiredSpinCount: resolveProfile(doc)?.spins?.count ?? 0,
})
if (!result) {
  console.log(JSON.stringify({ error: 'no coverage' }))
  process.exit(1)
}

console.log(
  JSON.stringify({
    stretchIndex: result.stretchIndex,
    touchFraction: result.touchFraction,
    balanceScore: result.balanceScore,
    coverageCeilingFraction: result.coverageCeilingFraction,
    pathCoverage: result.pathCoverage,
    engine: 'iceCoverage/v1',
  }),
)
