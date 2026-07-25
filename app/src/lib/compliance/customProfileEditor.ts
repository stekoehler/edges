import { parseSingleJump } from '../rosterIntel'
import { effectiveCustomProfileRules } from '../engine/customProfile/evaluate'
import type { ComplianceOverlay, CustomProfileRule } from '../types'
import { codesForJumpType, codesForRotation, scoredJumpGridCodes } from './jumpRuleGrid'

export const JUMP_MANDATORY_RULE_ID = 'jump-mandatory'
export const JUMP_BLOCK_RULE_ID = 'jump-block'

/** Normalize overlay for editor — always work with v2 rules in memory. */
export function editableRules(overlay: ComplianceOverlay): CustomProfileRule[] {
  return structuredClone(effectiveCustomProfileRules(overlay))
}

export function overlayWithRules(
  overlay: ComplianceOverlay,
  rules: CustomProfileRule[],
): ComplianceOverlay {
  return {
    ...overlay,
    schemaVersion: 2,
    rules,
    constraints: undefined,
  }
}

export function isJumpRule(rule: CustomProfileRule): boolean {
  return rule.scope.startsWith('jump.')
}

function legacyMandatoryCodes(rules: CustomProfileRule[]): string[] {
  const codes: string[] = []
  for (const rule of rules) {
    if (rule.scope === 'jump.code' && rule.effect === 'require') {
      codes.push(...(rule.target?.codes ?? []))
    }
    if (rule.scope === 'jump.axel' && (rule.effect === 'exact' || rule.effect === 'require')) {
      codes.push(rule.target?.axelCode ?? '2A')
    }
  }
  return codes
}

function legacyBlockCodes(rules: CustomProfileRule[]): string[] {
  const codes: string[] = []
  for (const rule of rules) {
    if (
      rule.scope === 'jump.code' &&
      rule.effect === 'forbid' &&
      (rule.target?.listMode ?? 'block') === 'block'
    ) {
      codes.push(...(rule.target?.codes ?? []))
    }
    if (rule.scope === 'jump.rotation' && rule.effect === 'max') {
      const maxAllowed = rule.value ?? 3
      for (const code of scoredJumpGridCodes()) {
        const parsed = parseSingleJump(code)
        if (parsed && parsed.rotations > maxAllowed) codes.push(code)
      }
    }
  }
  return codes
}

export function jumpMandatoryCodes(rules: CustomProfileRule[]): string[] {
  const direct =
    rules.find((r) => r.id === JUMP_MANDATORY_RULE_ID)?.target?.codes ??
    rules.find((r) => r.scope === 'jump.code' && r.effect === 'require')?.target?.codes
  if (direct?.length) return [...direct].sort()
  return [...new Set(legacyMandatoryCodes(rules))].sort()
}

export function jumpBlockCodes(rules: CustomProfileRule[]): string[] {
  const direct =
    rules.find((r) => r.id === JUMP_BLOCK_RULE_ID)?.target?.codes ??
    rules.find(
      (r) =>
        r.scope === 'jump.code' &&
        r.effect === 'forbid' &&
        (r.target?.listMode ?? 'block') === 'block',
    )?.target?.codes
  if (direct?.length) return [...direct].sort()
  return [...new Set(legacyBlockCodes(rules))].sort()
}

export function withJumpRuleCodes(
  rules: CustomProfileRule[],
  mandatory: string[],
  blocked: string[],
): CustomProfileRule[] {
  const rest = rules.filter((r) => !isJumpRule(r))
  const jumpRules: CustomProfileRule[] = []

  const mandatorySorted = [...new Set(mandatory)].sort()
  if (mandatorySorted.length) {
    jumpRules.push({
      id: JUMP_MANDATORY_RULE_ID,
      effect: 'require',
      scope: 'jump.code',
      target: { codes: mandatorySorted },
      message: `Mandatory jumps: ${mandatorySorted.join(', ')}`,
    })
  }

  const blockedSorted = [...new Set(blocked)].sort()
  if (blockedSorted.length) {
    jumpRules.push({
      id: JUMP_BLOCK_RULE_ID,
      effect: 'forbid',
      scope: 'jump.code',
      target: { codes: blockedSorted, listMode: 'block' },
      message: `Blocked jumps: ${blockedSorted.join(', ')}`,
    })
  }

  return [...rest, ...jumpRules]
}

export function setJumpMandatoryCodes(rules: CustomProfileRule[], codes: string[]): CustomProfileRule[] {
  return withJumpRuleCodes(rules, codes, jumpBlockCodes(rules))
}

export function setJumpBlockCodes(rules: CustomProfileRule[], codes: string[]): CustomProfileRule[] {
  return withJumpRuleCodes(rules, jumpMandatoryCodes(rules), codes)
}

export function toggleJumpMandatoryCode(rules: CustomProfileRule[], code: string): CustomProfileRule[] {
  const current = new Set(jumpMandatoryCodes(rules))
  if (current.has(code)) current.delete(code)
  else current.add(code)
  return setJumpMandatoryCodes(rules, [...current])
}

export function toggleJumpBlockCode(rules: CustomProfileRule[], code: string): CustomProfileRule[] {
  const current = new Set(jumpBlockCodes(rules))
  if (current.has(code)) current.delete(code)
  else current.add(code)
  return setJumpBlockCodes(rules, [...current])
}

export function toggleJumpMandatoryRotation(rules: CustomProfileRule[], rot: number): CustomProfileRule[] {
  const group = codesForRotation(rot)
  const current = new Set(jumpMandatoryCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setJumpMandatoryCodes(rules, [...current])
}

export function toggleJumpBlockRotation(rules: CustomProfileRule[], rot: number): CustomProfileRule[] {
  const group = codesForRotation(rot)
  const current = new Set(jumpBlockCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setJumpBlockCodes(rules, [...current])
}

export function toggleJumpMandatoryType(rules: CustomProfileRule[], type: import('../elementCode').JumpType): CustomProfileRule[] {
  const group = codesForJumpType(type)
  const current = new Set(jumpMandatoryCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setJumpMandatoryCodes(rules, [...current])
}

export function explicitBuilderRules(rules: CustomProfileRule[]): CustomProfileRule[] {
  return rules.filter((r) => r.id !== JUMP_MANDATORY_RULE_ID && r.id !== JUMP_BLOCK_RULE_ID)
}

export function toggleJumpBlockType(rules: CustomProfileRule[], type: import('../elementCode').JumpType): CustomProfileRule[] {
  const group = codesForJumpType(type)
  const current = new Set(jumpBlockCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setJumpBlockCodes(rules, [...current])
}
