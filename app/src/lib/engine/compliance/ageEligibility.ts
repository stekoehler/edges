/** Age eligibility vs requirements profile category — Comm 2770 novice bounds. */

import isuAgeGroups from '@data/catalogues/age-groups.isu.json'
import type { RequirementsProfile } from '../../data/registry'
import type { AthleteProfile } from '../../types-athlete'
import { resolveComplianceCategory, type AgeGroupsCatalogue } from '../../studio/ageGroupResolver'
import type { Finding, ProgramDocument } from '../../types'

const ISU = isuAgeGroups as AgeGroupsCatalogue

function levelForCategory(category: string) {
  return ISU.levels.find((l) => l.id === category)
}

function boundsForGender(
  level: NonNullable<ReturnType<typeof levelForCategory>>,
  gender: string | undefined,
): { minAge?: number; maxAge?: number } | null {
  const byGender = level.eligibility?.byGender
  if (!byGender) return null
  const g = gender ?? 'ladies'
  return byGender[g] ?? byGender.ladies ?? null
}

export function evaluateAgeEligibility(
  doc: ProgramDocument,
  requirementsProfile: RequirementsProfile,
  athlete: AthleteProfile | null | undefined,
): Finding[] {
  const category = requirementsProfile.category
  if (!category) return []

  const level = levelForCategory(category)
  if (!level?.eligibility) return []

  const findings: Finding[] = []
  const push = (status: Finding['status'], message: string) =>
    findings.push({ status, message, source: 'athlete' })

  if (!athlete?.age) {
    push('WARN', 'Age eligibility — set skater age on Athlete tab to verify category eligibility.')
    return findings
  }

  const gender = doc.competition?.gender
  const bounds = boundsForGender(level, gender)
  if (!bounds) return findings

  if (!gender && level.eligibility?.byGender) {
    push('WARN', 'Age eligibility — set program gender to verify age eligibility.')
    return findings
  }

  const age = athlete.age
  const label = level.label
  const genderLabel = gender ?? 'ladies'

  if (bounds.minAge != null && age < bounds.minAge) {
    push(
      'FAIL',
      `Age eligibility — age ${age} below ${label} minimum (${bounds.minAge}) for ${genderLabel}.`,
    )
    return findings
  }

  if (bounds.maxAge != null && age > bounds.maxAge) {
    push(
      'FAIL',
      `Age eligibility — age ${age} exceeds ${label} maximum (${bounds.maxAge}) for ${genderLabel}.`,
    )
    return findings
  }

  if (bounds.maxAge != null && age === bounds.maxAge) {
    push(
      'WARN',
      `Age eligibility — age ${age} at maximum; verify July 1 birth date for ${doc.competition?.season ?? 'this'} season.`,
    )
  } else {
    const max = bounds.maxAge != null ? `–${bounds.maxAge}` : '+'
    const min = bounds.minAge ?? '—'
    push(
      'PASS',
      `Age eligibility — age ${age} within ${label} bounds (${min}${max}) for ${genderLabel}.`,
    )
  }

  const athleteCategory = resolveComplianceCategory(athlete)
  if (athleteCategory && athleteCategory !== category) {
    push(
      'WARN',
      `Age eligibility — athlete level (${athleteCategory}) differs from program profile (${category}).`,
    )
  }

  return findings
}
