/**
 * CI parity runner — program score forecast (TypeScript).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { scoreProgram } from '../src/lib/engine/programScore'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

const root = resolve(import.meta.dirname, '../..')
const doc = JSON.parse(
  readFileSync(resolve(root, 'data/fixtures/example.junior-ladies-sp.json'), 'utf-8'),
) as ProgramDocument
const athlete = normalizeAthleteProfile(
  JSON.parse(readFileSync(resolve(root, 'data/fixtures/athlete.example.json'), 'utf-8')),
)

const forecast = scoreProgram(doc, athlete)
process.stdout.write(
  JSON.stringify(
    {
      tes: forecast.tes,
      pcs: forecast.pcs,
      tss: forecast.tss,
      pcsSource: forecast.pcsSource,
      elementCount: forecast.elements.length,
    },
    null,
    2,
  ) + '\n',
)
