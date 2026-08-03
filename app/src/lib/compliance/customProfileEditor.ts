import { parseSingleJump } from '../rosterIntel'
import { effectiveCustomProfileRules } from '../engine/customProfile/evaluate'
import type { ComplianceOverlay, CustomProfileRule } from '../types'
import { codesForJumpType, codesForRotation, scoredJumpGridCodes } from './jumpRuleGrid'
import { codesForSpinLevel, codesForSpinType } from './spinRuleGrid'

export const JUMP_MANDATORY_RULE_ID = 'jump-mandatory'
export const JUMP_BLOCK_RULE_ID = 'jump-block'

export const SPIN_BLOCK_CODES_RULE_ID = 'spin-block-codes'
export const SPIN_REQUIRE_F_RULE_ID = 'spin-require-f'
export const SPIN_REQUIRE_C_RULE_ID = 'spin-require-c'
export const SPIN_BLOCK_F_RULE_ID = 'spin-block-f'
export const SPIN_BLOCK_C_RULE_ID = 'spin-block-c'
export const SPIN_BLOCK_COMBO_RULE_ID = 'spin-block-combo'
export const SPIN_NO_F_ON_C_RULE_ID = 'spin-no-f-on-c'
export const SPIN_NO_C_ON_F_RULE_ID = 'spin-no-c-on-f'

const SPIN_SHORTCUT_RULE_IDS = new Set([
  SPIN_BLOCK_CODES_RULE_ID,
  SPIN_REQUIRE_F_RULE_ID,
  SPIN_REQUIRE_C_RULE_ID,
  SPIN_BLOCK_F_RULE_ID,
  SPIN_BLOCK_C_RULE_ID,
  SPIN_BLOCK_COMBO_RULE_ID,
  SPIN_NO_F_ON_C_RULE_ID,
  SPIN_NO_C_ON_F_RULE_ID,
])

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

/** Matches only the jump-code shortcut layer the mandatory/block grids own — mirrors
 *  isSpinShortcutRule's exact `spin.code` check. A prefix match on `jump.` would also catch
 *  `jump.axel`/`jump.rotation` rules the grids don't own, silently dropping them on every edit. */
export function isJumpRule(rule: CustomProfileRule): boolean {
  return rule.scope === 'jump.code'
}

export function isSpinShortcutRule(rule: CustomProfileRule): boolean {
  return SPIN_SHORTCUT_RULE_IDS.has(rule.id) || rule.scope === 'spin.code'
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
  return rules.filter(
    (r) =>
      r.id !== JUMP_MANDATORY_RULE_ID &&
      r.id !== JUMP_BLOCK_RULE_ID &&
      !SPIN_SHORTCUT_RULE_IDS.has(r.id),
  )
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

function spinFeatureRule(
  rules: CustomProfileRule[],
  id: string,
): CustomProfileRule | undefined {
  return rules.find((r) => r.id === id)
}

export function spinRequireFlyIn(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_REQUIRE_F_RULE_ID) != null
}

export function spinRequireChangeFoot(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_REQUIRE_C_RULE_ID) != null
}

export function spinBlockFlyIn(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_BLOCK_F_RULE_ID) != null
}

export function spinBlockChangeFoot(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_BLOCK_C_RULE_ID) != null
}

export function spinBlockCombo(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_BLOCK_COMBO_RULE_ID) != null
}

export function spinNoFlyInOnChangeFoot(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_NO_F_ON_C_RULE_ID) != null
}

export function spinNoChangeFootOnFlyIn(rules: CustomProfileRule[]): boolean {
  return spinFeatureRule(rules, SPIN_NO_C_ON_F_RULE_ID) != null
}

export function spinBlockCodes(rules: CustomProfileRule[]): string[] {
  const direct = spinFeatureRule(rules, SPIN_BLOCK_CODES_RULE_ID)?.target?.codes
  return direct?.length ? [...direct].sort() : []
}

function withoutSpinShortcuts(rules: CustomProfileRule[]): CustomProfileRule[] {
  return rules.filter((r) => !isJumpRule(r) && !isSpinShortcutRule(r))
}

function withSpinFeatureRules(
  rules: CustomProfileRule[],
  state: {
    requireFlyIn: boolean
    requireChangeFoot: boolean
    blockFlyIn: boolean
    blockChangeFoot: boolean
    blockCombo: boolean
    noFlyInOnChangeFoot: boolean
    noChangeFootOnFlyIn: boolean
    blockedCodes: string[]
  },
): CustomProfileRule[] {
  const rest = withoutSpinShortcuts(rules)
  const spinRules: CustomProfileRule[] = []

  if (state.requireFlyIn) {
    spinRules.push({
      id: SPIN_REQUIRE_F_RULE_ID,
      effect: 'require',
      scope: 'spin.features',
      target: { features: ['flyIn'] },
      message: 'Must include a fly-in spin',
    })
  }
  if (state.requireChangeFoot) {
    spinRules.push({
      id: SPIN_REQUIRE_C_RULE_ID,
      effect: 'require',
      scope: 'spin.features',
      target: { features: ['changeFoot'] },
      message: 'Must include a change-of-foot spin',
    })
  }
  if (state.blockFlyIn) {
    spinRules.push({
      id: SPIN_BLOCK_F_RULE_ID,
      effect: 'forbid',
      scope: 'spin.features',
      target: { features: ['flyIn'] },
      message: 'No fly-in spins',
    })
  }
  if (state.blockChangeFoot) {
    spinRules.push({
      id: SPIN_BLOCK_C_RULE_ID,
      effect: 'forbid',
      scope: 'spin.features',
      target: { features: ['changeFoot'] },
      message: 'No change-of-foot spins',
    })
  }
  if (state.blockCombo) {
    spinRules.push({
      id: SPIN_BLOCK_COMBO_RULE_ID,
      effect: 'forbid',
      scope: 'spin.features',
      target: { features: ['combo'] },
      message: 'No combination spins',
    })
  }
  if (state.noFlyInOnChangeFoot) {
    spinRules.push({
      id: SPIN_NO_F_ON_C_RULE_ID,
      effect: 'forbid',
      scope: 'spin.features',
      target: { features: ['flyIn'], when: { changeFoot: true } },
      message: 'No fly-in on change-of-foot spins',
    })
  }
  if (state.noChangeFootOnFlyIn) {
    spinRules.push({
      id: SPIN_NO_C_ON_F_RULE_ID,
      effect: 'forbid',
      scope: 'spin.features',
      target: { features: ['changeFoot'], when: { flyIn: true } },
      message: 'No change of foot on fly-in spins',
    })
  }

  const blockedSorted = [...new Set(state.blockedCodes)].sort()
  if (blockedSorted.length) {
    spinRules.push({
      id: SPIN_BLOCK_CODES_RULE_ID,
      effect: 'forbid',
      scope: 'spin.code',
      target: { codes: blockedSorted },
      message: `Blocked spins: ${blockedSorted.join(', ')}`,
    })
  }

  return [...rest, ...spinRules]
}

function currentSpinState(rules: CustomProfileRule[]) {
  return {
    requireFlyIn: spinRequireFlyIn(rules),
    requireChangeFoot: spinRequireChangeFoot(rules),
    blockFlyIn: spinBlockFlyIn(rules),
    blockChangeFoot: spinBlockChangeFoot(rules),
    blockCombo: spinBlockCombo(rules),
    noFlyInOnChangeFoot: spinNoFlyInOnChangeFoot(rules),
    noChangeFootOnFlyIn: spinNoChangeFootOnFlyIn(rules),
    blockedCodes: spinBlockCodes(rules),
  }
}

export function setSpinRequireFlyIn(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), requireFlyIn: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinRequireChangeFoot(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), requireChangeFoot: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinBlockFlyIn(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), blockFlyIn: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinBlockChangeFoot(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), blockChangeFoot: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinBlockCombo(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), blockCombo: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinNoFlyInOnChangeFoot(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), noFlyInOnChangeFoot: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinNoChangeFootOnFlyIn(rules: CustomProfileRule[], on: boolean): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), noChangeFootOnFlyIn: on }
  return withSpinFeatureRules(rules, state)
}

export function setSpinBlockCodes(rules: CustomProfileRule[], codes: string[]): CustomProfileRule[] {
  const state = { ...currentSpinState(rules), blockedCodes: codes }
  return withSpinFeatureRules(rules, state)
}

export function toggleSpinBlockCode(rules: CustomProfileRule[], code: string): CustomProfileRule[] {
  const current = new Set(spinBlockCodes(rules))
  if (current.has(code)) current.delete(code)
  else current.add(code)
  return setSpinBlockCodes(rules, [...current])
}

export function toggleSpinBlockType(
  rules: CustomProfileRule[],
  type: import('../elementCode').SpinType,
): CustomProfileRule[] {
  const group = codesForSpinType(type)
  const current = new Set(spinBlockCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setSpinBlockCodes(rules, [...current])
}

export function toggleSpinBlockLevel(
  rules: CustomProfileRule[],
  level: import('../elementCode').SpinLevel,
): CustomProfileRule[] {
  const group = codesForSpinLevel(level)
  const current = new Set(spinBlockCodes(rules))
  const allOn = group.every((c) => current.has(c))
  for (const c of group) {
    if (allOn) current.delete(c)
    else current.add(c)
  }
  return setSpinBlockCodes(rules, [...current])
}
