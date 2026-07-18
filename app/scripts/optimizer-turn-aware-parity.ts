/**
 * CI parity runner — turn-aware optimizer (TypeScript side).
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { proposeSlotAlternatives } from '../src/lib/engine/optimizerPropose'
import { applyStepSequenceSync } from '../src/lib/engine/stepSequence'
import { normalizeAthleteProfile } from '../src/lib/types-athlete'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

function turnEvent(id: string, code: string, startSec: number, ref?: string): ProgramEvent {
  return {
    id,
    kind: 'step',
    label: code,
    time: { startSec, durationSec: 2 },
    element: { code, type: 'step_turn' },
    ...(ref ? { stepSequenceRef: ref } : {}),
  }
}

function containerEvent(id: string, code: string, startSec: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    label: code,
    time: { startSec, durationSec: 4 },
    element: { code, type: 'step_sequence', plannedBaseValue: 2.6 },
  }
}

const doc = applyStepSequenceSync({
  formatVersion: '0.4',
  discipline: 'W',
  rink: { standard: 'olympic', units: 'm', origin: 'center' },
  music: { durationSec: 120 },
  events: [
    containerEvent('sq1', 'StSq2', 10),
    turnEvent('t1', 'Br', 10, 'sq1'),
    turnEvent('t2', 'Ro', 12, 'sq1'),
    turnEvent('t3', 'Co', 14, 'sq1'),
    turnEvent('t4', 'Tw', 16, 'sq1'),
    turnEvent('t5', 'Lo', 18, 'sq1'),
  ],
  ruleset: { id: 'isu.singles.2025-26.junior.ladies.sp', sovTableId: 'isu.comm2701.sov.2025-26' },
})

const athlete = normalizeAthleteProfile({
  athleteId: 'test',
  label: 'Test',
  discipline: 'singles',
  ageGroup: 'junior',
  roster: {
    jumps: [],
    spins: [],
    steps: [
      { code: 'StSq2', successRate: 0.95 },
      { code: 'StSq3', successRate: 0.9 },
    ],
  },
  provenance: {
    consent: {
      status: 'granted',
      attestation: {
        attestedBy: 'test',
        statement: 'test',
        timestampUtc: '2026-07-18T00:00:00.000Z',
        append_only: true,
      },
    },
  },
})

const eventId = process.env.OPTIMIZER_TURN_EVENT ?? 't1'
const proposals = proposeSlotAlternatives(doc, athlete, eventId).map((p) => ({
  code: p.code,
  absoluteEv: p.absoluteEv,
  deltaEv: p.deltaEv,
  turnEventId: p.turnSwap?.turnEventId,
  toCode: p.turnSwap?.toCode,
}))

process.stdout.write(JSON.stringify({ eventId, proposals }, null, 2) + '\n')
