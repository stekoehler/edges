import assert from 'node:assert/strict'
import {
  resolveEditDomain,
  resolveEditGrammar,
  EDIT_ROW_ORDER,
} from '../src/lib/studio/designEditGrammar'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

function elementEvent(type: string, code: string, id = 'e1'): ProgramEvent {
  return {
    id,
    kind: 'element',
    label: code,
    time: { startSec: 10, durationSec: 2 },
    element: { code, type },
  }
}

const emptyDoc: ProgramDocument = {
  formatVersion: '1',
  events: [],
}

assert.equal(resolveEditDomain(elementEvent('jump', '2A')), 'jump')

const jumpGrammar = resolveEditGrammar(emptyDoc, elementEvent('jump', '2A'))
assert.ok(jumpGrammar)
assert.deepEqual(jumpGrammar.row1, ['code', 'bv', 'goe', 'start', 'duration'])
assert.equal(jumpGrammar.row1.includes('label'), false)

const chsqGrammar = resolveEditGrammar(emptyDoc, elementEvent('choreo_sequence', 'ChSq1'))
assert.ok(chsqGrammar)
assert.equal(chsqGrammar.row1.includes('goe'), false)
assert.equal(chsqGrammar.row1.includes('label'), false)

const choreoGrammar = resolveEditGrammar(emptyDoc, {
  id: 'c1',
  kind: 'choreo',
  label: 'Fan kick',
  expressionId: 'choreo.fan_kick',
  time: { startSec: 5, durationSec: 2 },
})
assert.ok(choreoGrammar)
assert.deepEqual(choreoGrammar.row1, ['expression', 'start', 'duration', 'label'])

const turnGrammar = resolveEditGrammar(emptyDoc, {
  id: 't1',
  kind: 'step',
  label: '3Lz<',
  time: { startSec: 1, durationSec: 0.5 },
  element: { code: '3Lz<', type: 'step_turn' },
})
assert.ok(turnGrammar)
assert.deepEqual(turnGrammar.row1, ['code', 'start', 'duration'])
assert.equal(turnGrammar.row1.includes('label'), false)

assert.equal(EDIT_ROW_ORDER.indexOf('start'), 3)

console.log(JSON.stringify({ ok: true }))
