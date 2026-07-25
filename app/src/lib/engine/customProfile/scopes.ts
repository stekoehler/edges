import type { CustomProfileRuleScope } from '../../types'

export interface RuleScopeMeta {
  id: CustomProfileRuleScope
  label: string
  dimension: 'program' | 'jumps' | 'spins' | 'elements'
  description: string
}

/** UI + docs registry — R1 builder consumes this. */
export const CUSTOM_PROFILE_RULE_SCOPES: readonly RuleScopeMeta[] = [
  {
    id: 'duration.total',
    label: 'Program duration',
    dimension: 'program',
    description: 'Program music duration with optional grace (± seconds).',
  },
  {
    id: 'jump.axel',
    label: 'Axel requirement',
    dimension: 'jumps',
    description: 'Require an exact axel jump code (default 2A).',
  },
  {
    id: 'jump.rotation',
    label: 'Rotation cap',
    dimension: 'jumps',
    description: 'Maximum rotations per jump leg (solo jumps).',
  },
  {
    id: 'jump.code',
    label: 'Jump code list',
    dimension: 'jumps',
    description: 'Block or allow-only specific jump codes.',
  },
  {
    id: 'spin.features',
    label: 'Spin features',
    dimension: 'spins',
    description: 'Forbid fly-in, change of foot, or combo spin features.',
  },
  {
    id: 'element.type',
    label: 'Element types',
    dimension: 'elements',
    description: 'Forbid element types (e.g. choreo sequence).',
  },
] as const
