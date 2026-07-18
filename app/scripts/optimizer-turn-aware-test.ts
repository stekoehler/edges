/**
 * Turn-aware optimizer proposals — TypeScript smoke + structure checks.
 */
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

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const containerRows = proposeSlotAlternatives(doc, athlete, 'sq1')
assert('compiled container has turn proposals', containerRows.length > 0)
assert(
  'container proposals include turnSwap',
  containerRows.every((r) => r.turnSwap && r.detail && r.derivedCode),
)
assert('no opaque StSq-only swap on compiled container', !containerRows.some((r) => !r.turnSwap))

const turnRows = proposeSlotAlternatives(doc, athlete, 't1')
assert('linked turn has proposals', turnRows.length > 0)
assert(
  'turn proposals target t1',
  turnRows.every((r) => r.turnSwap?.turnEventId === 't1'),
)

const deliberate: ProgramDocument = {
  ...doc,
  events: [containerEvent('sq2', 'StSq3', 20)],
}
const shellRows = proposeSlotAlternatives(deliberate, athlete, 'sq2')
assert('deliberate shell uses opaque StSq codes', shellRows.some((r) => r.code === 'StSq2' && !r.turnSwap))

if (failed) {
  console.error(`[ERROR]: ${failed} optimizer turn-aware test(s) failed`)
  process.exit(1)
}
console.log('[OK]: optimizer turn-aware tests passed')
