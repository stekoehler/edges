import { newCustomProfileId } from './customProfiles'
import { createRuleForScope, formatDurationClock } from './ruleRegistry'
import type { CustomProfileRule, CustomProfileRuleScope } from '../types'

export { createRuleForScope, RULE_ROW_SCOPES } from './ruleRegistry'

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
  return createRuleForScope(scope)
}

export function ruleSummary(rule: CustomProfileRule): string {
  switch (rule.scope) {
    case 'duration.total': {
      const clock = rule.value != null ? formatDurationClock(rule.value) : '—'
      const grace = rule.graceSec ? ` ±${rule.graceSec}s` : ''
      return `Duration · ${rule.effect} ${clock}${grace}`
    }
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
    case 'element.type': {
      const label = rule.effect === 'require' ? 'Require types' : 'Ban types'
      return `${label} · ${(rule.target?.types ?? []).join(', ') || '—'}`
    }
    default:
      return rule.scope
  }
}
