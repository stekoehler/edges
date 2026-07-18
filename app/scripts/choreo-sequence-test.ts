/**
 * ChSq compile from linked choreo moves.
 * Run: npx vite-node scripts/choreo-sequence-test.ts
 */
import {
  applyChoreoSequenceSync,
  assessChSqFromMoves,
  CHSQ_CODE,
  isCompiledChoreoSequence,
  isUnlinkedCompileableChoreo,
} from '../src/lib/engine/choreoSequence'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

function choreoEvent(
  id: string,
  expressionId: string,
  label: string,
  startSec: number,
  ref?: string,
): ProgramEvent {
  return {
    id,
    kind: 'choreo',
    label,
    expressionId,
    time: { startSec, durationSec: 2.5 },
    ...(ref ? { choreoSequenceRef: ref } : {}),
  }
}

function containerEvent(id: string, startSec: number): ProgramEvent {
  return {
    id,
    kind: 'element',
    label: CHSQ_CODE,
    time: { startSec, durationSec: 4 },
    element: { code: CHSQ_CODE, type: 'choreo_sequence', plannedBaseValue: 3 },
  }
}

let failed = 0
function assert(label: string, cond: boolean) {
  if (!cond) {
    console.error(`[FAIL]: ${label}`)
    failed++
  }
}

const twoMoves = assessChSqFromMoves([
  choreoEvent('m1', 'choreo.lunge', 'Lunge', 10),
  choreoEvent('m2', 'choreo.fan_kick', 'Fan kick', 13),
])
assert('two distinct moves valid', twoMoves.valid)
assert('code ChSq1', twoMoves.code === CHSQ_CODE)

const dup = assessChSqFromMoves([
  choreoEvent('m1', 'choreo.lunge', 'Lunge', 10),
  choreoEvent('m2', 'choreo.lunge', 'Lunge', 13),
])
assert('duplicate moves invalid', !dup.valid)
assert('duplicate warning', dup.warnings.length > 0)

const autoDoc: ProgramDocument = {
  formatVersion: '0.4',
  discipline: 'singles',
  rink: { standard: 'iso_60x30', units: 'meters', origin: 'center', axes: 'x_long_y_short_z_up' },
  music: { durationSec: 160 },
  events: [
    containerEvent('cq1', 10),
    choreoEvent('m1', 'choreo.lunge', 'Lunge', 10, 'cq1'),
    choreoEvent('m2', 'choreo.hydroblade', 'Hydroblade', 14, 'cq1'),
  ],
  ruleset: { id: 'isu.singles.2025-26.junior.ladies.sp', sovTableId: 'isu.comm2701.sov.2025-26' },
}
const synced = applyChoreoSequenceSync(autoDoc)
const cq = synced.events.find((e) => e.id === 'cq1')
assert('auto-derive ChSq1 code', cq?.element?.code === CHSQ_CODE)
assert('auto-derive span', cq?.time.startSec === 10 && cq?.time.durationSec === 6.5)
assert('type choreo_sequence', cq?.element?.type === 'choreo_sequence')

const shell = containerEvent('shell', 10)
assert('opaque shell not compiled', !isCompiledChoreoSequence(shell, [shell]))
const compiled = containerEvent('c1', 10)
const linked = choreoEvent('m9', 'choreo.lunge', 'Lunge', 10, 'c1')
assert('linked moves => compiled', isCompiledChoreoSequence(compiled, [compiled, linked]))
assert('unlinked choreo eligible', isUnlinkedCompileableChoreo(choreoEvent('m10', 'choreo.lunge', 'Lunge', 20)))
assert('linked choreo not eligible', !isUnlinkedCompileableChoreo(linked))

if (failed) {
  console.error(`[ERROR]: ${failed} choreo sequence test(s) failed`)
  process.exit(1)
}
console.log('[OK]: choreo sequence tests passed')
