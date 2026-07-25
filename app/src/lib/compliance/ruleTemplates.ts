import { newCustomProfileId } from './customProfiles'
import type { CustomProfileRule, CustomProfileRuleScope } from '../types'

export const OTHER_RULE_TEMPLATES: readonly {
  scope: CustomProfileRuleScope
  label: string
  description: string
}[] = [
  {
    scope: 'spin.features',
    label: 'No spin features',
    description: 'Forbid fly-in, change of foot, or combo spin.',
  },
  {
    scope: 'element.type',
    label: 'Forbidden element types',
    description: 'Ban choreo sequence or other types.',
  },
] as const

export function newRuleId(): string {
  return newCustomProfileId()
}

export function createOtherRule(scope: CustomProfileRuleScope): CustomProfileRule {
  const id = newRuleId()
  if (scope === 'spin.features') {
    return {
      id,
      effect: 'forbid',
      scope: 'spin.features',
      message: 'No spin features allowed',
    }
  }
  if (scope === 'element.type') {
    return {
      id,
      effect: 'forbid',
      scope: 'element.type',
      target: { types: ['choreo_sequence'] },
      message: 'Choreographic sequence not permitted',
    }
  }
  throw new Error(`Unsupported other rule scope: ${scope}`)
}

export function ruleSummary(rule: CustomProfileRule): string {
  switch (rule.scope) {
    case 'jump.code':
      if (rule.effect === 'require') {
        return `Mandatory · ${(rule.target?.codes ?? []).join(', ') || '—'}`
      }
      return `Blocked · ${(rule.target?.codes ?? []).join(', ') || '—'}`
    case 'jump.axel':
      return `Axel · ${rule.target?.axelCode ?? '2A'} · ${rule.effect} ${rule.value ?? 1}`
    case 'jump.rotation':
      return `Rotation · max ${rule.value ?? 3} per leg`
    case 'spin.features':
      return 'No spin features'
    case 'element.type':
      return `Ban types · ${(rule.target?.types ?? []).join(', ') || '—'}`
    default:
      return rule.scope
  }
}
