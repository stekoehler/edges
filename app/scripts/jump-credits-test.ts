/**
 * Second-half factor and the 80% repeat, from the table shared with the Python engine.
 * Run: npx vite-node scripts/jump-credits-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { scoreProgram } from '../src/lib/engine/programScore'
import type { ProgramDocument } from '../src/lib/types'

type Jump = [number, string, number, number, number]
const table = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../data/fixtures/jump-credits.json'), 'utf-8'),
) as { cases: { name: string; ruleset: string; sov?: string; jumps: Jump[] }[] }

let failed = 0
for (const c of table.cases) {
  const doc = {
    formatVersion: '0.4',
    discipline: 'singles',
    segment: c.ruleset.endsWith('.sp') ? 'short' : 'free',
    music: { durationSec: 200 },
    ruleset: { id: c.ruleset, sovTableId: c.sov ?? 'isu.comm2786.sov.2026-27', mode: 'manual' },
    // Stored out of order on purpose: "last" goes by time.
    events: c.jumps
      .map(([startSec, code, plannedGOE], i) => ({
        id: `j${i}`,
        kind: 'element',
        time: { startSec, durationSec: 2 },
        element: { code, type: code.includes('+') ? 'jump_combo' : 'jump', plannedGOE },
      }))
      .reverse(),
  } as unknown as ProgramDocument
  const { elements } = scoreProgram(doc)
  c.jumps.forEach(([at, code, , base, goe], i) => {
    const line = elements[i]
    if (Math.abs(line.baseValue - base) < 0.001 && Math.abs(line.goePoints - goe) < 0.001) return
    console.error(`[FAIL]: ${c.name}: ${code} at ${at}s gives ${line.baseValue} + ${line.goePoints}, expected ${base} + ${goe}`)
    failed++
  })
}
if (failed) {
  console.error(`[ERROR]: ${failed} credited value(s) wrong`)
  process.exit(1)
}
console.log(`[SUCCESS]: jump-credits-test passed (${table.cases.length} programs)`)
