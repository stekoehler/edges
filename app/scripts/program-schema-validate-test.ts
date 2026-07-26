/**
 * Program schema validation on load.
 * Run: npx vite-node scripts/program-schema-validate-test.ts
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { validateProgramDocument } from '../src/lib/package/validateProgram'
import type { ProgramDocument } from '../src/lib/types'

function check(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/example.junior-ladies-sp.json')
const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

const warnings = validateProgramDocument(doc)
check(warnings.length === 0, `fixture should validate cleanly: ${warnings.join('; ')}`)

const withStepTurn: ProgramDocument = {
  ...doc,
  events: [
    ...doc.events,
    {
      id: 'e-schema-test-turn',
      kind: 'step',
      time: { startSec: 0, durationSec: 2 },
      element: { code: '3Lz<', type: 'step_turn' },
    },
  ],
}
check(
  validateProgramDocument(withStepTurn).length === 0,
  'step_turn element type should validate',
)

const broken = structuredClone(doc)
delete (broken as { events?: unknown }).events
const brokenWarnings = validateProgramDocument(broken)
check(brokenWarnings.length > 0, 'missing events should warn')
check(
  brokenWarnings.some((w) => w.includes('events') || w.includes('required')),
  `expected events warning, got: ${brokenWarnings.join('; ')}`,
)

console.log('[SUCCESS]: program-schema-validate-test passed')
