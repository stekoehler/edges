import { childChoreoMovesForSequence } from '../engine/choreoSequence'
import { childTurnsForSequence } from '../engine/stepSequence'
import type { ProgramDocument, ProgramEvent } from '../types'

/** Canonical edit-row field ids in membership order (not fixed grid positions). */
export const EDIT_ROW_ORDER = [
  'code',
  'bv',
  'goe',
  'start',
  'duration',
  'label',
] as const

export type EditFieldId =
  | (typeof EDIT_ROW_ORDER)[number]
  | 'expression' /** identity column for expressive types */

export type EditDomain =
  | 'jump'
  | 'jump_combo'
  | 'jump_sequence'
  | 'spin'
  | 'pair_spin'
  | 'step'
  | 'step_sequence'
  | 'choreo_sequence'
  | 'step_turn'
  | 'choreo'
  | 'pose'
  | 'theatrical'

export type EditIdentity = 'code' | 'expression' | 'intent'

export interface EditGrammar {
  domain: EditDomain
  layout: 'scored' | 'expressive'
  row1: readonly EditFieldId[]
  identity: EditIdentity
  /** Code / BV / start derived from linked children — read-only where applicable. */
  derived: boolean
}

/** Per-type field membership — the only per-type variation. */
const GRAMMAR: Record<
  EditDomain,
  Pick<EditGrammar, 'layout' | 'row1' | 'identity'>
> = {
  jump: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  jump_combo: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  jump_sequence: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  spin: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  pair_spin: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  step: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  step_sequence: {
    layout: 'scored',
    row1: ['code', 'bv', 'goe', 'start', 'duration'],
    identity: 'code',
  },
  choreo_sequence: {
    layout: 'scored',
    row1: ['code', 'bv', 'start', 'duration'],
    identity: 'code',
  },
  step_turn: {
    layout: 'scored',
    row1: ['code', 'start', 'duration'],
    identity: 'code',
  },
  choreo: {
    layout: 'expressive',
    row1: ['expression', 'start', 'duration', 'label'],
    identity: 'expression',
  },
  pose: {
    layout: 'expressive',
    row1: ['expression', 'start', 'duration', 'label'],
    identity: 'intent',
  },
  theatrical: {
    layout: 'expressive',
    row1: ['expression', 'start', 'duration', 'label'],
    identity: 'intent',
  },
}

export function resolveEditDomain(event: ProgramEvent): EditDomain | null {
  if (event.kind === 'choreo') return 'choreo'
  if (event.kind === 'pose') return 'pose'
  if (event.kind === 'theatrical') return 'theatrical'
  if (event.kind === 'step' || event.kind === 'transition') return 'step_turn'

  const type = event.element?.type
  if (!type || event.kind !== 'element') return null

  if (
    type === 'jump' ||
    type === 'jump_combo' ||
    type === 'jump_sequence' ||
    type === 'spin' ||
    type === 'pair_spin' ||
    type === 'step' ||
    type === 'step_sequence' ||
    type === 'choreo_sequence'
  ) {
    return type
  }
  if (type === 'step_turn') return 'step_turn'
  if (type.includes('jump')) return type.includes('+') ? 'jump_combo' : 'jump'
  if (type.includes('spin')) return 'spin'
  return null
}

export function isDerivedEditTarget(doc: ProgramDocument, event: ProgramEvent): boolean {
  if (event.element?.type === 'step_sequence') {
    return childTurnsForSequence(doc.events, event.id).length > 0
  }
  if (event.element?.type === 'choreo_sequence') {
    return childChoreoMovesForSequence(doc.events, event.id).length > 0
  }
  return false
}

/**
 * Choreo move slotted under a compiled choreo sequence — replace would orphan linkage
 * (the write path in `applyBuilderToSelected` has no resync for a choreo-linked replace).
 * A step-sequence-linked TURN is fine to replace: it keeps its `stepSequenceRef` and the
 * container re-derives its level/BV/code automatically on the next `applySequenceSync`.
 */
export function isSequenceLinkedChild(event: ProgramEvent): boolean {
  return Boolean(event.choreoSequenceRef)
}

export function canArmBuilderReplace(doc: ProgramDocument, event: ProgramEvent): boolean {
  if (isDerivedEditTarget(doc, event)) return false
  if (isSequenceLinkedChild(event)) return false
  return true
}

export function resolveEditGrammar(doc: ProgramDocument, event: ProgramEvent): EditGrammar | null {
  const domain = resolveEditDomain(event)
  if (!domain) return null
  const base = GRAMMAR[domain]
  const derived = domain === 'step_sequence' || domain === 'choreo_sequence'
    ? isDerivedEditTarget(doc, event)
    : false
  return { domain, derived, ...base }
}

export function identityFieldLabel(grammar: EditGrammar): string {
  if (grammar.layout === 'expressive') {
    return grammar.identity === 'expression' ? 'Name' : 'Intent'
  }
  return 'Code'
}
