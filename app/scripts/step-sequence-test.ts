import {
  assessStSqLevel,
  applyStepSequenceSync,
  GOLDEN_NOTATIONS,
  isCompiledStepSequence,
  isUnlinkedCompileableTurn,
} from '../src/lib/engine/stepSequence'
import { resolveTurnsCatalogue } from '../src/lib/data/registry'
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

let failed = 0

function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const cat = resolveTurnsCatalogue()
const rules = cat?.stepSequenceRules
if (!rules) {
  console.error('[FAIL]: turns catalogue rules missing')
  process.exit(1)
}

const golden = assessStSqLevel(GOLDEN_NOTATIONS, rules)
assert('golden difficult count', golden.difficultCount === 11)
assert('golden level 4', golden.level === '4')
assert('golden code StSq4', golden.code === 'StSq4')
assert('golden both-dir types', golden.bothDirectionTypes.includes('Br'))

const basic = assessStSqLevel(
  [
    { code: 'Br', foot: 'L', edge: 'FO', direction: 'CCW' },
    { code: 'Mo', foot: 'R', edge: 'FI', direction: 'CW' },
  ],
  rules,
)
assert('two turns -> StSqB', basic.level === 'B' && basic.code === 'StSqB')

const autoDoc: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'W',
  rink: { standard: 'olympic', units: 'm', origin: 'center' },
  music: { durationSec: 120 },
  events: [
    containerEvent('sq1', 'StSq3', 10),
    turnEvent('t1', 'Br', 10, 'sq1'),
    turnEvent('t2', 'Ro', 12, 'sq1'),
    turnEvent('t3', 'Co', 14, 'sq1'),
    turnEvent('t4', 'Tw', 16, 'sq1'),
    turnEvent('t5', 'Lo', 18, 'sq1'),
  ],
  ruleset: { id: 'profile.junior-ladies-sp', sovTableId: 'isu.elements.2025-26' },
}
const synced = applyStepSequenceSync(autoDoc)
const sq = synced.events.find((e) => e.id === 'sq1')
assert('auto-derive updates container code', sq?.element?.code === 'StSq2')
assert('auto-derive updates container span', sq?.time.startSec === 10 && sq?.time.durationSec === 10)

const afterDelete: ProgramDocument = {
  ...synced,
  events: synced.events.filter((e) => e.id !== 't5'),
}
const resynced = applyStepSequenceSync(afterDelete)
const sq2 = resynced.events.find((e) => e.id === 'sq1')
assert('auto-derive after child delete', sq2?.element?.code === 'StSqB')

const emptied: ProgramDocument = {
  ...autoDoc,
  events: autoDoc.events.map((e) =>
    e.id === 't1' || e.id === 't2' || e.id === 't3' || e.id === 't4' || e.id === 't5'
      ? { ...e, stepSequenceRef: 'sq2' }
      : e,
  ),
}
const afterSteal = applyStepSequenceSync(emptied)
const orphan = afterSteal.events.find((e) => e.id === 'sq1')
assert('empty container resets to StSqB', orphan?.element?.code === 'StSqB')

const shell = containerEvent('sqShell', 'StSq3', 10)
assert('opaque shell not compiled', !isCompiledStepSequence(shell, [shell]))
const compiled = containerEvent('sqC', 'StSq2', 10)
const linked = turnEvent('t9', 'Br', 10, 'sqC')
assert('linked turns => compiled', isCompiledStepSequence(compiled, [compiled, linked]))
assert('unlinked turn eligible', isUnlinkedCompileableTurn(turnEvent('t10', 'Ro', 20)))
assert('linked turn not eligible', !isUnlinkedCompileableTurn(linked))

if (failed) {
  console.error(`[ERROR]: ${failed} step sequence test(s) failed`)
  process.exit(1)
}

console.log('[OK]: step sequence tests passed')
