/**
 * Edit-pane Replace handoff — armBuilderReplace + cross-type applyBuilderToSelected.
 * Run: npx vite-node scripts/builder-replace-handoff-test.ts
 */
import assert from 'node:assert/strict'
import { get } from 'svelte/store'
import {
  applyBuilderToSelected,
  armBuilderReplace,
  builderReplaceTargetId,
  clearBuilderReplace,
  program,
} from '../src/lib/store'
import { isDerivedEditTarget } from '../src/lib/studio/designEditGrammar'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

const jumpEvent: ProgramEvent = {
  id: 'e1',
  kind: 'element',
  label: '3Lz',
  time: { startSec: 12, durationSec: 1.2 },
  element: { code: '3Lz', type: 'jump', plannedGOE: 2.5, plannedBaseValue: 6 },
  entry: { pos: { x: 1, y: 2 } },
  exit: { pos: { x: 3, y: 4 } },
}

const baseDoc: ProgramDocument = {
  formatVersion: '1',
  events: [jumpEvent],
}

program.set(structuredClone(baseDoc))
clearBuilderReplace()

applyBuilderToSelected('e1', 'CSSp4', 'spin')
const after = get(program)!
const replaced = after.events.find((e) => e.id === 'e1')!
assert.equal(replaced.element?.type, 'spin')
assert.equal(replaced.element?.code, 'CSSp4')
assert.equal(replaced.element?.plannedGOE, 2.5)
assert.equal(replaced.time.startSec, 12)
assert.equal(replaced.time.durationSec, 1.2)
assert.equal(replaced.entry?.pos?.x, 1)
assert.equal(replaced.exit?.pos?.y, 4)

program.set(structuredClone(baseDoc))
clearBuilderReplace()
assert.equal(armBuilderReplace('e1'), 'jump')
assert.equal(get(builderReplaceTargetId), 'e1')

const spinEvent: ProgramEvent = {
  ...jumpEvent,
  id: 'e2',
  element: { code: 'USp4', type: 'spin' },
}
program.set({ ...baseDoc, events: [spinEvent] })
clearBuilderReplace()
assert.equal(armBuilderReplace('e2'), 'spin')

const theatrical: ProgramEvent = {
  id: 't1',
  kind: 'theatrical',
  label: 'Moment',
  time: { startSec: 0, durationSec: 3 },
}
program.set({ formatVersion: '1', events: [theatrical] })
clearBuilderReplace()
assert.equal(armBuilderReplace('t1'), 'theatrical')

const stsq: ProgramEvent = {
  id: 'sq',
  kind: 'element',
  time: { startSec: 0 },
  element: { code: 'StSq4', type: 'step_sequence' },
}
const turn: ProgramEvent = {
  id: 'turn1',
  kind: 'step',
  time: { startSec: 0 },
  stepSequenceRef: 'sq',
  element: { code: '3Lz<', type: 'step_turn' },
}
const derivedDoc: ProgramDocument = { formatVersion: '1', events: [stsq, turn] }
assert.ok(isDerivedEditTarget(derivedDoc, stsq))
program.set(derivedDoc)
clearBuilderReplace()
assert.equal(armBuilderReplace('sq'), null)
assert.equal(get(builderReplaceTargetId), null)

// A turn linked into a compiled StSq stays replaceable — it keeps its stepSequenceRef and
// the container re-derives level/BV/code on the next sync (unlike a container itself, or a
// choreo-linked move, neither of which can be independently replaced).
assert.equal(armBuilderReplace('turn1'), 'step')
assert.equal(get(builderReplaceTargetId), 'turn1')

program.set(derivedDoc)
clearBuilderReplace()
applyBuilderToSelected('turn1', '3Lz', 'jump')
const afterChildJump = get(program)!.events.find((e) => e.id === 'turn1')!
assert.equal(afterChildJump.kind, 'step')
assert.equal(afterChildJump.stepSequenceRef, 'sq')
assert.equal(afterChildJump.element?.code, '3Lz<')

// A choreo move linked into a compiled ChSq stays blocked — applyBuilderToSelected has no
// resync path for a choreo-linked replace (unlike the step case above).
const choreoMove: ProgramEvent = {
  id: 'move1',
  kind: 'choreo',
  time: { startSec: 0, durationSec: 1 },
  choreoSequenceRef: 'chsq',
  expressionId: 'spiral',
}
program.set({ formatVersion: '1', events: [choreoMove] })
clearBuilderReplace()
assert.equal(armBuilderReplace('move1'), null)
assert.equal(get(builderReplaceTargetId), null)

program.set({ formatVersion: '1', events: [jumpEvent] })
clearBuilderReplace()
armBuilderReplace('e1')
program.set({ formatVersion: '1', events: [] })
assert.equal(get(builderReplaceTargetId), null)

console.log('[SUCCESS] builder-replace-handoff-test passed')
