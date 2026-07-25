import type { ComplianceConstraint, CustomProfileRule } from '../../types'

function ruleId(kind: string, index: number): string {
  return `migrated-${kind}-${index}`
}

/** Map v1 chip constraints to v2 rules (deterministic ids for parity tests). */
export function migrateV1Constraints(constraints: ComplianceConstraint[]): CustomProfileRule[] {
  return constraints.map((constraint, index) => {
    switch (constraint.kind) {
      case 'spin.noFeatures':
        return {
          id: ruleId('spin.noFeatures', index),
          effect: 'forbid',
          scope: 'spin.features',
          message: constraint.message,
        }
      case 'element.forbiddenTypes':
        return {
          id: ruleId('element.forbiddenTypes', index),
          effect: 'forbid',
          scope: 'element.type',
          target: { types: [...constraint.types] },
          message: constraint.message,
        }
      case 'jump.maxRevolution':
        return {
          id: ruleId('jump.maxRevolution', index),
          effect: 'max',
          scope: 'jump.rotation',
          value: constraint.max,
          message: constraint.message,
        }
      default: {
        const _exhaustive: never = constraint
        throw new Error(`Unknown constraint kind: ${String(_exhaustive)}`)
      }
    }
  })
}
