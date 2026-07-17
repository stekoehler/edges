/**
 * CI parity runner — TS engine golden output for comparison with Python reference.
 * Usage (from app/): npx tsx scripts/parity.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { checkCompliance, isCompliant } from '../src/lib/engine/compliance'
import { elementValue } from '../src/lib/engine/score'
import type { ProgramDocument } from '../src/lib/types'

const fixturePath = resolve(import.meta.dirname, '../../data/fixtures/example.junior-ladies-sp.json')
const doc = JSON.parse(readFileSync(fixturePath, 'utf-8')) as ProgramDocument

const elements = doc.events
  .filter((e) => e.kind === 'element' && e.element)
  .map((e) => ({
    code: e.element!.code,
    value: elementValue(e.element!.code, doc),
  }))

const totalTes = Math.round(elements.reduce((s, e) => s + (e.value ?? 0), 0) * 100) / 100
const findings = checkCompliance(doc)
const compliant = isCompliant(findings)
const failCount = findings.filter((f) => f.status === 'FAIL').length

const out = {
  engine: 'typescript',
  fixture: 'example.junior-ladies-sp.json',
  totalTes,
  compliant,
  failCount,
  rulesetId: doc.ruleset?.id ?? null,
  elements: Object.fromEntries(elements.map((e) => [e.code, e.value])),
}

process.stdout.write(JSON.stringify(out, null, 2) + '\n')
