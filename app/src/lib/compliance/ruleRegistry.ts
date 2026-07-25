import type { CustomProfileRule, CustomProfileRuleEffect, CustomProfileRuleScope } from '../types'
import { newRuleId } from './ruleTemplates'

export type RuleTargetPicker = 'duration' | 'elementTypes' | 'none'

export interface RuleEffectOption {
  id: CustomProfileRuleEffect
  label: string
}

export interface RuleScopeDefinition {
  id: CustomProfileRuleScope
  label: string
  dimension: 'program' | 'jumps' | 'spins' | 'elements'
  allowedEffects: readonly CustomProfileRuleEffect[]
  targetPicker: RuleTargetPicker
  defaultEffect: CustomProfileRuleEffect
  addLabel: string
}

export const RULE_EFFECT_OPTIONS: readonly RuleEffectOption[] = [
  { id: 'exact', label: 'Set exactly' },
  { id: 'max', label: 'At most' },
  { id: 'min', label: 'At least' },
  { id: 'require', label: 'Force' },
  { id: 'forbid', label: 'Block' },
] as const

/** Scopes exposed in the sentence row builder (+ Add rule). Jump codes use shortcut grids. */
export const RULE_ROW_SCOPES: readonly RuleScopeDefinition[] = [
  {
    id: 'duration.total',
    label: 'Program duration',
    dimension: 'program',
    allowedEffects: ['exact', 'max', 'min'],
    targetPicker: 'duration',
    defaultEffect: 'exact',
    addLabel: 'Duration limit',
  },
  {
    id: 'spin.features',
    label: 'Spin features',
    dimension: 'spins',
    allowedEffects: ['forbid'],
    targetPicker: 'none',
    defaultEffect: 'forbid',
    addLabel: 'No spin features',
  },
  {
    id: 'element.type',
    label: 'Element types',
    dimension: 'elements',
    allowedEffects: ['forbid', 'require'],
    targetPicker: 'elementTypes',
    defaultEffect: 'forbid',
    addLabel: 'Forbidden element types',
  },
] as const

export function scopeDefinition(scope: CustomProfileRuleScope): RuleScopeDefinition | undefined {
  return RULE_ROW_SCOPES.find((s) => s.id === scope)
}

export function effectLabel(effect: CustomProfileRuleEffect): string {
  return RULE_EFFECT_OPTIONS.find((e) => e.id === effect)?.label ?? effect
}

export function createRuleForScope(scope: CustomProfileRuleScope): CustomProfileRule {
  const def = scopeDefinition(scope)
  if (!def) throw new Error(`Scope not available in row builder: ${scope}`)

  const id = newRuleId()
  const effect = def.defaultEffect

  if (scope === 'duration.total') {
    return {
      id,
      effect,
      scope,
      value: 150,
      graceSec: 5,
      message: 'Program duration within limit',
    }
  }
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
  throw new Error(`Unhandled scope: ${scope}`)
}

export function formatDurationClock(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function parseDurationClock(input: string): number | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  if (trimmed.includes(':')) {
    const [mRaw, sRaw] = trimmed.split(':')
    const m = Number.parseInt(mRaw, 10)
    const s = Number.parseInt(sRaw, 10)
    if (!Number.isFinite(m) || !Number.isFinite(s) || s < 0 || s >= 60) return null
    return m * 60 + s
  }
  const n = Number.parseFloat(trimmed)
  return Number.isFinite(n) && n >= 0 ? n : null
}
