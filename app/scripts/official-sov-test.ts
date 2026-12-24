/**
 * The scoring engine must reproduce every singles row of the official ISU Scale of Values.
 * Parity with the Python engine can't catch a wrong rule that both sides share; this can.
 * Run: npx vite-node scripts/official-sov-test.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { scoreProgram } from '../src/lib/engine/programScore'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

const sov = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../data/fixtures/sov.comm2786.singles.json'), 'utf-8'),
) as { rows: Record<string, number[]> }

const problems: string[] = []
const near = (a: number, b: number) => Math.abs(a - b) < 0.001

function typeOf(code: string): string {
  if (code.includes('+')) return 'jump_combo'
  if (code.startsWith('StSq')) return 'step_sequence'
  if (code.startsWith('ChSq')) return 'choreo_sequence'
  return code.includes('Sp') ? 'spin' : 'jump'
}

function score(code: string, plannedGOE: number, extra: Partial<ProgramDocument> = {}) {
  const event = {
    id: 'e',
    kind: 'element',
    time: { startSec: 5 },
    element: { code, type: typeOf(code), plannedGOE },
  } as unknown as ProgramEvent
  const doc = {
    formatVersion: '0.4',
    discipline: 'singles',
    segment: 'free',
    ruleset: { sovTableId: 'isu.comm2786.sov.2026-27' },
    rink: { standard: 'isu', units: 'm', origin: 'center' },
    music: { durationSec: 240 },
    events: [event],
    ...extra,
  } as ProgramDocument
  return scoreProgram(doc)
}
const line = (code: string, goe = 0) => score(code, goe).elements[0]

for (const [code, row] of Object.entries(sov.rows)) {
  if (!near(line(code).baseValue, row[5])) {
    problems.push(`${code}: base ${line(code).baseValue}, ISU ${row[5]}`)
    continue
  }
  for (let goe = -5; goe <= 5; goe++) {
    if (goe === 0) continue
    const got = line(code, goe).goePoints
    if (!near(got, row[goe + 5])) problems.push(`${code} GOE ${goe}: ${got}, ISU ${row[goe + 5]}`)
  }
}

function expect(label: string, got: number, want: number) {
  if (!near(got, want)) problems.push(`${label}: ${got}, expected ${want}`)
}

// Rule 353 1.h)i): base values add up; GOE uses the most difficult jump, signs included.
expect('3Lz+3T base', line('3Lz+3T').baseValue, 10.1)
expect('3Lz+3T GOE +3', line('3Lz+3T', 3).goePoints, 1.77)
expect('3Lo<+3T GOE +1 follows 3T', line('3Lo<+3T', 1).goePoints, 0.42)
expect('Euler adds nothing', line('2A+1Eu+3S').baseValue, 7.6)

// Program component factors, senior and junior.
const components = { composition: 8, presentation: 8, skatingSkills: 8 }
const athlete = { pcsBaseline: components } as unknown as Parameters<typeof scoreProgram>[1]
for (const category of ['senior', 'junior']) {
  for (const [gender, short, free] of [
    ['men', 1.67, 3.33],
    ['ladies', 1.33, 2.67],
    // What the app itself stores.
    ['male', 1.67, 3.33],
    ['female', 1.33, 2.67],
  ] as const) {
    for (const [segment, factor] of [['short', short], ['free', free]] as const) {
      const doc = { ...baseDoc(), segment, competition: { category, gender } } as ProgramDocument
      const f = scoreProgram(doc, athlete)
      expect(`${category} ${gender} ${segment} factor`, f.pcsComponents.segmentFactor, factor)
      expect(`${category} ${gender} ${segment} PCS`, f.pcs, 3 * Math.round(800 * factor) / 100)
    }
  }
}
// Novice factors, Comm 2770.
for (const [category, gender, segment, factor] of [
  ['basic-novice', 'men', 'free', 1.67],
  ['basic-novice', 'ladies', 'free', 1.67],
  ['intermediate-novice', 'men', 'free', 2],
  ['intermediate-novice', 'ladies', 'free', 1.7],
  ['advanced-novice', 'men', 'short', 1.2],
  ['advanced-novice', 'ladies', 'short', 1.07],
  ['advanced-novice', 'men', 'free', 2.4],
  ['advanced-novice', 'ladies', 'free', 2.13],
  ['advanced-novice', 'male', 'free', 2.4],
  ['advanced-novice', 'female', 'free', 2.13],
] as const) {
  const doc = { ...baseDoc(), segment, competition: { category, gender } } as ProgramDocument
  expect(`${category} ${gender} ${segment} factor`, scoreProgram(doc, athlete).pcsComponents.segmentFactor, factor)
}
function baseDoc() {
  return {
    formatVersion: '0.4',
    discipline: 'singles',
    rink: { standard: 'isu', units: 'm', origin: 'center' },
    music: { durationSec: 240 },
    events: [],
  }
}

if (problems.length) {
  for (const p of problems.slice(0, 15)) console.error(`[FAIL]: ${p}`)
  console.error(`[ERROR]: ${problems.length} value(s) differ from the official table`)
  process.exit(1)
}
console.log(`[SUCCESS]: official-sov-test passed (${Object.keys(sov.rows).length} ISU rows, every GOE step)`)
