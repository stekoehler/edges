/** Structured jump combination rules — Advanced Novice SP and successors. */

import { parseSingleJump } from '../../rosterIntel'
import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { isAxel, jumpPassElements, soloJumpCodes, stripSigns } from '../complianceHelpers'

export interface JumpSlots {
  requiredAxel: string | null
  soloNonAxel: string | null
}

export function parseComboLegs(code: string): { rotations: number; type: string; raw: string }[] {
  const normalized = code.replace('+SEQ', '')
  return normalized
    .split('+')
    .map((leg) => leg.trim())
    .filter(Boolean)
    .map((raw) => {
      const parsed = parseSingleJump(raw)
      if (!parsed) return { rotations: 0, type: '', raw }
      return { rotations: parsed.rotations, type: parsed.type, raw }
    })
}

export function resolveJumpSlots(doc: ProgramDocument, profile: RequirementsProfile): JumpSlots {
  const soloJumps = soloJumpCodes(doc)
  const reqAxel = profile.jumps?.requiredAxel

  let requiredAxel: string | null = null
  if (reqAxel?.axelType) {
    requiredAxel = soloJumps.find((c) => isAxel(c)) ?? null
  } else if (reqAxel?.code) {
    requiredAxel = soloJumps.find((c) => stripSigns(c) === reqAxel.code) ?? null
  }

  let soloNonAxel: string | null = null
  for (const code of soloJumps) {
    if (isAxel(code)) continue
    if (requiredAxel && stripSigns(code) === stripSigns(requiredAxel)) continue
    soloNonAxel = code
    break
  }

  return { requiredAxel, soloNonAxel }
}

function legMatchesPattern(
  legs: ReturnType<typeof parseComboLegs>,
  pattern: string,
): boolean {
  if (legs.length !== 2) return false
  const [a, b] = legs
  if (pattern === 'double+double') return a.rotations === 2 && b.rotations === 2
  if (pattern === 'double+triple') return a.rotations === 2 && b.rotations === 3
  return false
}

function legMatchesSlot(leg: ReturnType<typeof parseComboLegs>[number], slotCode: string): boolean {
  const parsed = parseSingleJump(slotCode)
  if (!parsed) return stripSigns(leg.raw) === stripSigns(slotCode)
  if (isAxel(slotCode)) {
    return leg.type === 'A'
  }
  return leg.type === parsed.type && leg.rotations === parsed.rotations
}

function comboElements(doc: ProgramDocument) {
  return jumpPassElements(doc).filter((e) =>
    ['jump_combo', 'jump_sequence'].includes(e.element?.type ?? ''),
  )
}

export function evaluateJumpCombination(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const comboRule = profile.jumps?.combination
  if (!comboRule) return []
  const structured =
    comboRule.legs != null ||
    comboRule.patterns?.length ||
    comboRule.secondJump ||
    comboRule.forbidRepeatOf?.length ||
    comboRule.forbidTypes?.length
  if (!structured) return []

  const findings: Finding[] = []
  const ok = (message: string) => findings.push({ status: 'PASS', message, source: 'base' })
  const fail = (message: string) => findings.push({ status: 'FAIL', message, source: 'base' })
  const warn = (message: string) => findings.push({ status: 'WARN', message, source: 'base' })

  const combos = comboElements(doc)
  const expectedCount = comboRule.count ?? 0
  if (combos.length !== expectedCount) {
    fail(`Jump combination — ${combos.length} combo(s); profile requires ${expectedCount}.`)
    return findings
  }
  if (expectedCount === 0) return findings

  const combo = combos[0]
  const code = combo.element?.code ?? ''
  const legs = parseComboLegs(code).filter((l) => l.type)

  if (comboRule.legs != null && legs.length !== comboRule.legs) {
    fail(`Jump combination — expected ${comboRule.legs} legs; found ${legs.length} in ${code}.`)
    return findings
  }

  const patterns = comboRule.patterns ?? []
  if (patterns.length && !patterns.some((p) => legMatchesPattern(legs, p))) {
    fail(
      `Jump combination — must match ${patterns.join(' or ')}; found ${code}.`,
    )
    return findings
  }

  const second = comboRule.secondJump
  if (second && legs.length >= 2) {
    const leg = legs[1]
    const typeOk = !second.type || leg.type === second.type
    const minOk = second.minRot == null || leg.rotations >= second.minRot
    const maxOk = second.maxRot == null || leg.rotations <= second.maxRot
    if (typeOk && minOk && maxOk) {
      ok(`Jump combination — second leg ${leg.raw} satisfies Toe Loop requirement.`)
    } else {
      fail(`Jump combination — second leg must be double or triple Toe Loop; found ${leg.raw}.`)
    }
  }

  const slots = resolveJumpSlots(doc, profile)
  const missingSlots: string[] = []
  if (comboRule.forbidRepeatOf?.includes('requiredAxel') && !slots.requiredAxel) {
    missingSlots.push('required axel solo')
  }
  if (comboRule.forbidRepeatOf?.includes('soloNonAxel') && !slots.soloNonAxel) {
    missingSlots.push('solo non-axel jump')
  }
  if (missingSlots.length) {
    warn(
      `Jump combination — cannot verify repeat rules until ${missingSlots.join(' and ')} assigned.`,
    )
    return findings
  }

  for (const leg of legs) {
    if (comboRule.forbidTypes?.includes(leg.type)) {
      fail(`Jump combination — forbidden jump type ${leg.type} in ${code}.`)
      return findings
    }
    if (slots.requiredAxel && comboRule.forbidRepeatOf?.includes('requiredAxel')) {
      if (legMatchesSlot(leg, slots.requiredAxel)) {
        fail(`Jump combination — ${leg.raw} repeats required axel solo (${slots.requiredAxel}).`)
        return findings
      }
    }
    if (slots.soloNonAxel && comboRule.forbidRepeatOf?.includes('soloNonAxel')) {
      if (legMatchesSlot(leg, slots.soloNonAxel)) {
        fail(`Jump combination — ${leg.raw} repeats solo non-axel jump (${slots.soloNonAxel}).`)
        return findings
      }
    }
  }

  ok(`Jump combination — ${code}; second leg Toe Loop; no repeat of axel or solo jump.`)
  return findings
}
