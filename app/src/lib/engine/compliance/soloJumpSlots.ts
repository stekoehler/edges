/** The two prescribed solo jumps of a short program — Rule 611 a) Axel and b) solo jump. */

import type { RequirementsProfile } from '../../data/registry'
import type { Finding, ProgramDocument } from '../../types'
import { isAxel, soloJumpCodes, stripSigns } from '../complianceHelpers'
import { parseComboLegs } from '../jumpLegs'
import type { JumpSlots } from './jumpCombo'

type SoloJumpRule = NonNullable<NonNullable<RequirementsProfile['jumps']>['soloJump']>

function satisfies(code: string, rule: SoloJumpRule): boolean {
  if (rule.codes) return rule.codes.includes(stripSigns(code))
  return rule.rotations?.includes(parseComboLegs(code)[0]?.rotations ?? 0) ?? false
}

/**
 * Which solo jump fills which slot. An Axel can fill either (2A as the Axel, 3A as the solo jump),
 * so take the pairing that satisfies both when there is one; otherwise the nearest guess, so the
 * repeat checks still have something to compare with.
 */
export function resolvePrescribedSolos(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): JumpSlots {
  const rule = profile.jumps?.soloJump ?? {}
  const axelCodes = profile.jumps?.requiredAxel?.soloCodes ?? []
  const solos = soloJumpCodes(doc)
  const axels = solos.filter((c) => axelCodes.includes(stripSigns(c)))

  for (const axel of axels) {
    const solo = solos.find((c) => satisfies(c, rule) && stripSigns(c) !== stripSigns(axel))
    if (solo) return { requiredAxel: axel, soloNonAxel: solo }
  }
  const requiredAxel = axels[0] ?? null
  const rest = solos.filter((_, i) => requiredAxel === null || i !== solos.indexOf(requiredAxel))
  const soloNonAxel =
    rest.find((c) => satisfies(c, rule)) ?? rest.find((c) => !isAxel(c)) ?? rest[0] ?? null
  return { requiredAxel, soloNonAxel }
}

const ROTATION_NAMES = ['', 'single', 'double', 'triple', 'quadruple', 'quintuple']

export function evaluateSoloJumpSlots(
  doc: ProgramDocument,
  profile: RequirementsProfile,
): Finding[] {
  const rule = profile.jumps?.soloJump
  const axelCodes = profile.jumps?.requiredAxel?.soloCodes
  if (!rule || !axelCodes) return []

  const { requiredAxel, soloNonAxel: solo } = resolvePrescribedSolos(doc, profile)
  const finding = (status: Finding['status'], message: string): Finding => ({
    status,
    message,
    source: 'base',
  })
  const wanted = rule.codes
    ? rule.codes.join(' or ')
    : `a ${(rule.rotations ?? []).map((r) => ROTATION_NAMES[r]).join(' or ')} jump`

  const axelFinding = requiredAxel
    ? finding('PASS', `Solo Axel present (${requiredAxel}).`)
    : finding('FAIL', `Solo Axel missing — needs ${axelCodes.join(' or ')} on its own, outside the combination.`)

  if (!solo) return [axelFinding, finding('FAIL', `Solo jump missing — needs ${wanted}.`)]
  if (requiredAxel && stripSigns(solo) === stripSigns(requiredAxel)) {
    return [axelFinding, finding('FAIL', `Solo jump — ${solo} repeats the solo Axel; needs ${wanted}.`)]
  }
  return [
    axelFinding,
    satisfies(solo, rule)
      ? finding('PASS', `Solo jump present (${solo}).`)
      : finding('FAIL', `Solo jump — must be ${wanted}; found ${solo}.`),
  ]
}
