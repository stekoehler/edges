/** Novice FS variety jump bonus — scoring/optimizer only, not compliance. */

import type { JumpType } from '../elementCode'
import type { RequirementsProfile } from '../data/registry'
import { jumpPassElements } from './complianceHelpers'
import { parseSingleJump } from '../rosterIntel'
import type { ProgramDocument } from '../types'

export const DEFAULT_VARIETY_TYPES: JumpType[] = ['A', 'T', 'S', 'Lo', 'F', 'Lz']

export interface VarietyProgress {
  present: JumpType[]
  missing: JumpType[]
  required: JumpType[]
}

function comboLegs(code: string): string[] {
  return code
    .replace('+SEQ', '')
    .split('+')
    .map((leg) => leg.trim())
    .filter(Boolean)
}

/** All listed jump legs: solo jumps + each combo/sequence leg. */
export function jumpLegsFromProgram(doc: ProgramDocument): string[] {
  const legs: string[] = []
  for (const event of jumpPassElements(doc)) {
    const code = event.element?.code ?? ''
    if (event.element?.type === 'jump') {
      legs.push(code)
      continue
    }
    if (code.includes('+')) {
      legs.push(...comboLegs(code))
    } else {
      legs.push(code)
    }
  }
  return legs
}

/** Unique jump types across the program; Euler excluded. */
export function collectJumpTypes(doc: ProgramDocument): Set<JumpType> {
  const types = new Set<JumpType>()
  for (const leg of jumpLegsFromProgram(doc)) {
    const parsed = parseSingleJump(leg)
    if (!parsed || parsed.type === 'Eu') continue
    types.add(parsed.type)
  }
  return types
}

function requiredTypes(profile: RequirementsProfile): JumpType[] {
  const configured = profile.jumps?.varietyBonus?.types
  if (configured?.length) return configured as JumpType[]
  return DEFAULT_VARIETY_TYPES
}

export function varietyBonusConfig(profile: RequirementsProfile | null | undefined) {
  return profile?.jumps?.varietyBonus ?? null
}

export function missingVarietyTypes(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): JumpType[] {
  const config = varietyBonusConfig(profile)
  if (!config || !profile) return []
  const present = collectJumpTypes(doc)
  return requiredTypes(profile).filter((t) => !present.has(t))
}

export function varietyProgress(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): VarietyProgress | null {
  const config = varietyBonusConfig(profile)
  if (!config || !profile) return null
  const required = requiredTypes(profile)
  const presentSet = collectJumpTypes(doc)
  const present = required.filter((t) => presentSet.has(t))
  const missing = required.filter((t) => !presentSet.has(t))
  return { present, missing, required }
}

export function varietyBonusEligible(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): boolean {
  return missingVarietyTypes(doc, profile).length === 0 && varietyBonusConfig(profile) != null
}

export function varietyBonusPoints(
  doc: ProgramDocument,
  profile: RequirementsProfile | null | undefined,
): number {
  const config = varietyBonusConfig(profile)
  if (!config || !varietyBonusEligible(doc, profile)) return 0
  return config.points ?? 0
}

export function varietyBonusNote(
  before: VarietyProgress | null,
  after: VarietyProgress | null,
  points: number,
): string | undefined {
  if (!before || !after || points <= 0) return undefined
  const gained = after.present.filter((t) => !before.present.includes(t))
  if (gained.length === 0) return undefined
  if (after.missing.length === 0) {
    return `Completes variety set (+${points})`
  }
  const labels = gained.join(', ')
  return `Adds ${labels} toward variety bonus (+${points} when complete)`
}
