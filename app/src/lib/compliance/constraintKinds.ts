import type { ComplianceConstraint, ComplianceConstraintKind } from '../types'

export interface ConstraintKindDef {
  kind: ComplianceConstraintKind
  label: string
  description: string
}

/** Registry for Settings constraint picker — chip row when ≤8 kinds. */
export const OVERLAY_CONSTRAINT_KINDS: readonly ConstraintKindDef[] = [
  {
    kind: 'spin.noFeatures',
    label: 'No spin features',
    description: 'Fail if fly-in, change of foot, or combo spin.',
  },
  {
    kind: 'element.forbiddenTypes',
    label: 'Forbidden types',
    description: 'Ban element types (e.g. choreo sequence).',
  },
  {
    kind: 'jump.maxRevolution',
    label: 'Max jump revolution',
    description: 'Cap rotation count per jump leg (e.g. no quads).',
  },
] as const

export const FORBIDDEN_ELEMENT_TYPES = [
  { id: 'jump', label: 'Jumps' },
  { id: 'spin', label: 'Spins' },
  { id: 'step_sequence', label: 'Step sequences' },
  { id: 'choreo_sequence', label: 'Choreo sequences' },
] as const

export function defaultConstraint(kind: ComplianceConstraintKind): ComplianceConstraint {
  switch (kind) {
    case 'spin.noFeatures':
      return { kind, message: 'No spin features allowed' }
    case 'element.forbiddenTypes':
      return {
        kind,
        types: ['choreo_sequence'],
        message: 'Choreographic sequence not permitted',
      }
    case 'jump.maxRevolution':
      return { kind, max: 3, message: 'No quads — maximum triple rotation per jump leg' }
    default: {
      const _exhaustive: never = kind
      throw new Error(`Unknown constraint kind: ${String(_exhaustive)}`)
    }
  }
}
