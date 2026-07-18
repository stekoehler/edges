import { readFileSync } from 'node:fs'

import { computeIceCoverage } from '../src/lib/studio/iceCoverage'

const path = process.argv[2]
if (!path) {
  console.error('usage: ice-coverage-parity.ts <program.json>')
  process.exit(1)
}

const doc = JSON.parse(readFileSync(path, 'utf8')) as { events: import('../src/lib/types').ProgramEvent[] }
const result = computeIceCoverage(doc.events ?? [], { speedMps: 5.5 })
if (!result) {
  console.log(JSON.stringify({ error: 'no coverage' }))
  process.exit(1)
}

console.log(
  JSON.stringify({
    stretchIndex: result.stretchIndex,
    touchFraction: result.touchFraction,
    balanceScore: result.balanceScore,
    pathCoverage: result.pathCoverage,
    engine: 'iceCoverage/v1',
  }),
)
