/**
 * WP-G7 R0 — v1 chip constraints migrate to identical v2 findings.
 * Run: npx vite-node scripts/custom-profile-migrate-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  evaluateCustomProfile,
  effectiveCustomProfileRules,
} from '../src/lib/engine/customProfile/evaluate'
import { migrateV1Constraints } from '../src/lib/engine/customProfile/migrateV1'
import type { ComplianceOverlay, ProgramDocument } from '../src/lib/types'

const ROOT = resolve(import.meta.dirname, '../..')
const FIXTURE = resolve(ROOT, 'data/fixtures/example.junior-ladies-sp.json')
const COMPLIANCE = resolve(ROOT, 'data/fixtures/compliance')

const V1_FIXTURES = [
  'overlay.no-spin-features.json',
  'overlay.forbidden-choreo.json',
  'overlay.max-triple.json',
] as const

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

function normalize(findings: { status: string; message: string }[]): string[] {
  return findings.map((f) => `${f.status}:${f.message}`).sort()
}

const baseDoc = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as ProgramDocument

for (const name of V1_FIXTURES) {
  const v1 = JSON.parse(readFileSync(resolve(COMPLIANCE, name), 'utf-8')) as ComplianceOverlay
  const doc: ProgramDocument = {
    ...baseDoc,
    ruleset: { ...baseDoc.ruleset, overlay: v1 },
  }

  const fromV1 = evaluateCustomProfile(doc, v1)
  const migrated: ComplianceOverlay = {
    ...v1,
    schemaVersion: 2,
    rules: migrateV1Constraints(v1.constraints ?? []),
    constraints: undefined,
  }
  const fromV2 = evaluateCustomProfile(doc, migrated)

  assert(
    JSON.stringify(normalize(fromV1)) === JSON.stringify(normalize(fromV2)),
    `${name}: migrated findings match v1`,
  )

  const effective = effectiveCustomProfileRules(v1)
  assert(effective.length === (v1.constraints?.length ?? 0), `${name}: rule count`)
}

process.stdout.write(JSON.stringify({ ok: true, fixtures: V1_FIXTURES.length }) + '\n')
