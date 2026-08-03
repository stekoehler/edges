/**
 * Accepting an optimizer-proposed element swap must be one atomic mutation — one undo entry
 * that fully reverts it. Before this fix, ProtocolPanel's applyProposal() called
 * updateElement/updateEvent/updateElement separately (up to 3 updateProgram calls, each pushing
 * its own history snapshot), so one undo only partially reverted an accepted suggestion, leaving
 * code and label mismatched. Found while auditing the optimizer apply-flow for the same
 * silent-corruption bug class already fixed elsewhere this session.
 *
 * Run: npx vite-node scripts/optimizer-apply-atomic-test.ts
 */

import assert from 'node:assert/strict'
import { get } from 'svelte/store'
import { applyElementCodeSwap } from '../src/lib/document/domains/eventStore'
import { applyDocumentUndo } from '../src/lib/document/core'
import { canUndo, resetProgramHistory } from '../src/lib/studio/programHistory'
import { program } from '../src/lib/store'
import type { ProgramDocument, ProgramEvent } from '../src/lib/types'

const jumpEvent: ProgramEvent = {
  id: 'e1',
  kind: 'element',
  label: '3Lz',
  time: { startSec: 12, durationSec: 1.2 },
  element: { code: '3Lz', type: 'jump', plannedGOE: 2.5, plannedBaseValue: 5.9 },
  entry: { pos: { x: 1, y: 2 } },
  exit: { pos: { x: 3, y: 4 } },
}

const baseDoc: ProgramDocument = {
  formatVersion: '1',
  events: [jumpEvent],
}

program.set(structuredClone(baseDoc))
resetProgramHistory()

applyElementCodeSwap('e1', '3Lo', 5.1)

const after = get(program)!
const swapped = after.events.find((e) => e.id === 'e1')!
assert.equal(swapped.element?.code, '3Lo', 'code swapped')
assert.equal(swapped.label, '3Lo', 'label swapped along with code')
assert.equal(swapped.element?.plannedBaseValue, 5.1, 'plannedBaseValue swapped')
assert.equal(swapped.element?.plannedGOE, 2.5, 'unrelated fields untouched')

assert.equal(get(canUndo), true, 'exactly one undo-able step exists after the swap')

applyDocumentUndo()
const reverted = get(program)!.events.find((e) => e.id === 'e1')!
assert.equal(reverted.element?.code, '3Lz', 'one undo fully reverts code')
assert.equal(reverted.label, '3Lz', 'one undo fully reverts label — not left mismatched')
assert.equal(reverted.element?.plannedBaseValue, 5.9, 'one undo fully reverts plannedBaseValue')
assert.equal(get(canUndo), false, 'a single undo consumed the entire swap, not just part of it')

// A swap to a code the current ruleset can't derive a base value for must not leave the OLD
// element's plannedBaseValue silently attached to the NEW code.
program.set(structuredClone(baseDoc))
resetProgramHistory()
applyElementCodeSwap('e1', 'UnknownCode', undefined)
const noBv = get(program)!.events.find((e) => e.id === 'e1')!
assert.equal(noBv.element?.code, 'UnknownCode')
assert.equal(
  noBv.element?.plannedBaseValue,
  undefined,
  'no stale plannedBaseValue survives a swap to a code with no derivable value',
)

resetProgramHistory()
program.set(null)

console.log('[SUCCESS]: optimizer-apply-atomic-test passed')
