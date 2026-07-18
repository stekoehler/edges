/**
 * CI parity runner — optimizer proposals (TypeScript).
 * Usage (from app/): npx vite-node scripts/optimizer-parity.ts
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { proposeSlotAlternatives } from '../src/lib/engine/optimizerPropose'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument } from '../src/lib/types'

const root = resolve(import.meta.dirname, '../..')
const doc = JSON.parse(
  readFileSync(resolve(root, 'data/fixtures/example.junior-ladies-sp.json'), 'utf-8'),
) as ProgramDocument
const athlete = normalizeAthleteProfile(
  JSON.parse(readFileSync(resolve(root, 'data/fixtures/athlete.example.json'), 'utf-8')),
)

const eventId = process.env.OPTIMIZER_PARITY_EVENT ?? 'e5'
const proposals = proposeSlotAlternatives(doc, athlete, eventId)

const out = {
  engine: 'typescript',
  eventId,
  proposals: proposals.map((p) => ({
    code: p.code,
    absoluteEv: p.absoluteEv,
    deltaEv: p.deltaEv,
    confidence: p.confidence,
    evTier: p.evTier,
    compliant: p.compliant,
  })),
}

process.stdout.write(JSON.stringify(out, null, 2) + '\n')
