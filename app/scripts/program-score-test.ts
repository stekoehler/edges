/**
 * Program score forecast — TypeScript smoke tests.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { scoreProgram } from '../src/lib/engine/programScore'
import { DEFAULT_PLANNED_GOE } from '../src/lib/engine/score'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

const root = resolve(import.meta.dirname, '../..')

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const doc = JSON.parse(
  readFileSync(resolve(root, 'data/fixtures/example.junior-ladies-sp.json'), 'utf-8'),
) as ProgramDocument

const athleteRaw = JSON.parse(
  readFileSync(resolve(root, 'data/fixtures/athlete.example.json'), 'utf-8'),
)

const athlete = normalizeAthleteProfile(athleteRaw)
const forecast = scoreProgram(doc, athlete)

assert('TES matches BV when GOE neutral', forecast.tes === 30.8)
assert('PCS junior short preset', forecast.pcs === 20.0)
assert('TSS is TES + PCS', forecast.tss === 50.8)
assert('element lines count', forecast.elements.length === 7)

const goeDoc: ProgramDocument = structuredClone(doc)
const jump = goeDoc.events.find((e) => e.id === 'e3')
if (jump?.element) jump.element.plannedGOE = 2
const goeForecast = scoreProgram(goeDoc, athlete)
const jumpLine = goeForecast.elements.find((l) => l.eventId === 'e3')
assert('GOE increases TES', (jumpLine?.goePoints ?? 0) > 0)
assert('planned GOE default is zero', DEFAULT_PLANNED_GOE === 0)

const grassroots = normalizeAthleteProfile({ ...athleteRaw, ageGroup: 'grassroots' })
const grassrootsPcs = scoreProgram(doc, grassroots)
assert('grassroots PCS lower', grassrootsPcs.pcs < forecast.pcs)

if (failed) {
  console.error(`[ERROR]: ${failed} program score test(s) failed`)
  process.exit(1)
}
console.log('[OK]: program score tests passed')
