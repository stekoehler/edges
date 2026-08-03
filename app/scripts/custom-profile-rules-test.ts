/**
 * WP-G7 R0 — custom profile v2 jump rule evaluators.
 * Run: npx vite-node scripts/custom-profile-rules-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { evaluateCustomProfile } from '../src/lib/engine/customProfile/evaluate'
import type { ComplianceOverlay, ProgramDocument } from '../src/lib/types'

const ROOT = resolve(import.meta.dirname, '../..')
const FIXTURE = resolve(ROOT, 'data/fixtures/example.junior-ladies-sp.json')
const COMPLIANCE = resolve(ROOT, 'data/fixtures/compliance')

function loadOverlay(name: string): ComplianceOverlay {
  return JSON.parse(readFileSync(resolve(COMPLIANCE, name), 'utf-8')) as ComplianceOverlay
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg)
}

const baseDoc = JSON.parse(readFileSync(FIXTURE, 'utf-8')) as ProgramDocument

const must2a = loadOverlay('overlay.v2.must-have-2a.json')
const no2aDoc: ProgramDocument = {
  ...baseDoc,
  events: baseDoc.events.filter((e) => e.element?.code !== '2A'),
}
assert(
  evaluateCustomProfile(no2aDoc, must2a).some((f) => f.status === 'FAIL' && f.message.includes('2A')),
  'mandatory 2A fails without 2A',
)
assert(
  evaluateCustomProfile(baseDoc, must2a).some((f) => f.status === 'PASS'),
  'mandatory 2A passes JL SP fixture',
)

// 2A embedded as a combo's own leg (no separate solo 2A pass) must still satisfy a mandatory
// jump.code rule — a coach-authored "must include 2A" rule shouldn't false-FAIL a program where
// the double Axel was legally combined rather than skated solo.
const embedded2aDoc: ProgramDocument = {
  ...baseDoc,
  events: baseDoc.events.map((e) =>
    e.element?.code === '2A' ? { ...e, element: { ...e.element, code: '2A+2T', type: 'jump_combo' } } : e,
  ),
}
assert(
  !evaluateCustomProfile(embedded2aDoc, must2a).some((f) => f.status === 'FAIL'),
  'mandatory 2A rule passes when 2A is embedded as a combo leg, not skated solo',
)

// jump.axel: same combo-embedded-axel blind spot as jump.code above, in the sibling evaluator.
const requireAxel: ComplianceOverlay = {
  id: 'v2-require-axel',
  label: 'Require 2A',
  schemaVersion: 2,
  rules: [
    { id: 'axel', effect: 'require', scope: 'jump.axel', target: { axelCode: '2A' }, message: 'Need 2A' },
  ],
}
assert(
  evaluateCustomProfile(baseDoc, requireAxel).some((f) => f.status === 'PASS'),
  'jump.axel require passes when 2A is a solo pass',
)
assert(
  !evaluateCustomProfile(embedded2aDoc, requireAxel).some((f) => f.status === 'FAIL'),
  'jump.axel require passes when 2A is embedded as a combo leg, not skated solo',
)

const block3lz = loadOverlay('overlay.v2.block-3lz.json')
const with3lz: ProgramDocument = {
  ...baseDoc,
  events: [
    ...baseDoc.events,
    {
      id: 'jz',
      kind: 'element',
      time: { startSec: 99 },
      element: { code: '3Lz', type: 'jump' },
    },
  ],
}
assert(
  evaluateCustomProfile(with3lz, block3lz).some((f) => f.status === 'FAIL' && f.message.includes('3Lz')),
  'block-3lz fails on 3Lz',
)

const allowJumps = loadOverlay('overlay.v2.allow-jumps.json')
const withQuad: ProgramDocument = {
  ...baseDoc,
  events: [
    {
      id: 'q',
      kind: 'element',
      time: { startSec: 0 },
      element: { code: '4T', type: 'jump' },
    },
  ],
}
assert(
  evaluateCustomProfile(withQuad, allowJumps).some((f) => f.status === 'FAIL'),
  'allow-list fails on 4T',
)
assert(
  evaluateCustomProfile(
    {
      ...withQuad,
      events: [
        {
          id: 'a',
          kind: 'element',
          time: { startSec: 0 },
          element: { code: '2A', type: 'jump' },
        },
      ],
    },
    allowJumps,
  ).some((f) => f.status === 'PASS'),
  'allow-list passes 2A',
)

const maxTriple = loadOverlay('overlay.max-triple.json')
const v2MaxTriple: ComplianceOverlay = {
  id: 'v2-max',
  label: 'No quads v2',
  schemaVersion: 2,
  rules: [
    {
      id: 'rot',
      effect: 'max',
      scope: 'jump.rotation',
      value: 3,
      message: 'No quads — triple maximum per jump leg',
    },
  ],
}
assert(
  evaluateCustomProfile(withQuad, v2MaxTriple).some((f) => f.status === 'FAIL' && f.message.includes('4T')),
  'jump.rotation max 3 fails on 4T',
)
assert(
  evaluateCustomProfile(withQuad, maxTriple).some((f) => f.status === 'FAIL'),
  'v1 max-triple fixture still fails on 4T via migration',
)

const duration150 = loadOverlay('overlay.v2.duration-150.json')
assert(
  evaluateCustomProfile(
    { ...baseDoc, music: { ...baseDoc.music, durationSec: 152 } },
    duration150,
  ).some((f) => f.status === 'PASS'),
  'duration exact 150±5 passes at 152s',
)
assert(
  evaluateCustomProfile(baseDoc, duration150).some((f) => f.status === 'FAIL'),
  'duration exact 150±5 fails at 160s (JL SP fixture)',
)

const spinFcCombo = loadOverlay('overlay.v2.spin-fc-combo.json')
const flyOnCombo: ProgramDocument = {
  ...baseDoc,
  events: [
    ...baseDoc.events.filter((e) => e.element?.type !== 'spin'),
    {
      id: 'bad-combo',
      kind: 'element',
      time: { startSec: 50 },
      element: { code: 'FCCoSp3', type: 'spin' },
    },
    {
      id: 'bad-f-and-c',
      kind: 'element',
      time: { startSec: 80 },
      element: { code: 'FCCSp4', type: 'spin' },
    },
  ],
}
assert(
  evaluateCustomProfile(flyOnCombo, spinFcCombo).some(
    (f) => f.status === 'FAIL' && f.message.includes('FCCoSp3'),
  ),
  'no fly-in on C spin fails FCCoSp3',
)
assert(
  evaluateCustomProfile(flyOnCombo, spinFcCombo).some(
    (f) => f.status === 'FAIL' && f.message.includes('FCCSp4'),
  ),
  'no C on F spin fails FCCSp4',
)
const okSpins: ProgramDocument = {
  ...baseDoc,
  events: [
    ...baseDoc.events.filter((e) => e.element?.type !== 'spin'),
    {
      id: 'fly-only',
      kind: 'element',
      time: { startSec: 50 },
      element: { code: 'FSSp3', type: 'spin' },
    },
    {
      id: 'c-only',
      kind: 'element',
      time: { startSec: 80 },
      element: { code: 'CCoSp3', type: 'spin' },
    },
  ],
}
assert(
  !evaluateCustomProfile(okSpins, spinFcCombo).some((f) => f.status === 'FAIL'),
  'F-only and C-only spins pass combo rules',
)

const blockLsp = loadOverlay('overlay.v2.block-lsp3.json')
const withFlsp: ProgramDocument = {
  ...baseDoc,
  events: [
    ...baseDoc.events,
    {
      id: 'flsp',
      kind: 'element',
      time: { startSec: 99 },
      element: { code: 'FLSp3', type: 'spin' },
    },
  ],
}
assert(
  evaluateCustomProfile(withFlsp, blockLsp).some(
    (f) => f.status === 'FAIL' && f.message.includes('FLSp3'),
  ),
  'blocked LSp3 fails on FLSp3 variant',
)

process.stdout.write(JSON.stringify({ ok: true }) + '\n')
