/**
 * WP-G — compliance overlay fixtures expose required fields and known constraint kinds.
 * Run: npx vite-node scripts/compliance-overlay-schema-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import type { ComplianceConstraintKind } from '../src/lib/types'

const ROOT = resolve(import.meta.dirname, '../..')
const FIXTURE_DIR = resolve(ROOT, 'data/fixtures/compliance')

const V1_FIXTURES = [
  'overlay.no-spin-features.json',
  'overlay.forbidden-choreo.json',
  'overlay.max-triple.json',
] as const

const V2_FIXTURES = [
  'overlay.v2.must-have-2a.json',
  'overlay.v2.block-3lz.json',
  'overlay.v2.allow-jumps.json',
] as const

const KINDS = new Set<ComplianceConstraintKind>([
  'spin.noFeatures',
  'element.forbiddenTypes',
  'jump.maxRevolution',
])

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

for (const name of V1_FIXTURES) {
  const overlay = JSON.parse(readFileSync(resolve(FIXTURE_DIR, name), 'utf-8')) as {
    id?: string
    label?: string
    constraints?: Array<{ kind?: string; types?: string[] }>
  }
  assert(Boolean(overlay.id?.trim()), `${name}: id required`)
  assert(Boolean(overlay.label?.trim()), `${name}: label required`)
  assert(Array.isArray(overlay.constraints) && overlay.constraints.length > 0, `${name}: constraints`)

  for (const constraint of overlay.constraints ?? []) {
    assert(KINDS.has(constraint.kind as ComplianceConstraintKind), `${name}: known kind`)
    if (constraint.kind === 'element.forbiddenTypes') {
      assert(
        Array.isArray(constraint.types) && constraint.types.length > 0,
        `${name}: forbiddenTypes needs types`,
      )
    }
    if (constraint.kind === 'jump.maxRevolution') {
      assert(
        typeof (constraint as { max?: number }).max === 'number',
        `${name}: jump.maxRevolution needs max`,
      )
    }
  }
}

for (const name of V2_FIXTURES) {
  const overlay = JSON.parse(readFileSync(resolve(FIXTURE_DIR, name), 'utf-8')) as {
    id?: string
    label?: string
    schemaVersion?: number
    rules?: Array<{ id?: string; effect?: string; scope?: string }>
  }
  assert(Boolean(overlay.id?.trim()), `${name}: id required`)
  assert(Boolean(overlay.label?.trim()), `${name}: label required`)
  assert(overlay.schemaVersion === 2, `${name}: schemaVersion 2`)
  assert(Array.isArray(overlay.rules) && overlay.rules.length > 0, `${name}: rules`)
  for (const rule of overlay.rules ?? []) {
    assert(Boolean(rule.id?.trim()), `${name}: rule id`)
    assert(Boolean(rule.effect), `${name}: rule effect`)
    assert(Boolean(rule.scope), `${name}: rule scope`)
  }
}

process.stdout.write(
  JSON.stringify({
    ok: true,
    count: V1_FIXTURES.length + V2_FIXTURES.length,
    schema: 'compliance-overlay.schema.json',
  }) +
    '\n',
)
