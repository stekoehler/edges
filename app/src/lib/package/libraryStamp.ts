/**
 * Library glance fields stamped into manifest on pack/save.
 */

import { checkCompliance } from '../engine/compliance'
import { scoreProgram } from '../engine/programScore'
import { friendlyRequirementsProfileLabel } from '../studio/profileLabels'
import { programElementsPlacementComplete } from '../studio/placement'
import type { AthleteProfile } from '../types-athlete'
import type { PackageManifest, ProgramDocument } from '../types'

export type LibraryComplianceStatus = 'pass' | 'warn' | 'fail' | 'deferred' | 'unknown'

export function buildLibraryStamp(
  program: ProgramDocument,
  athleteProfile?: AthleteProfile | null,
): PackageManifest['library'] {
  const rulesetId = program.ruleset?.id
  const overlayLabel = program.ruleset?.overlay?.label?.trim() || undefined
  const rulesetLabel = rulesetId ? friendlyRequirementsProfileLabel(rulesetId) : undefined

  const hasElements = program.events.some((e) => e.kind === 'element' && e.element)
  const placementComplete = programElementsPlacementComplete(program)

  let complianceStatus: LibraryComplianceStatus = 'unknown'
  let complianceFailCount = 0
  let complianceWarnCount = 0
  let topFindings: string[] = []

  if (!hasElements) {
    complianceStatus = 'unknown'
  } else if (!placementComplete) {
    complianceStatus = 'deferred'
  } else if (!rulesetId) {
    complianceStatus = 'unknown'
  } else {
    const findings = checkCompliance(program)
    complianceFailCount = findings.filter((f) => f.status === 'FAIL').length
    complianceWarnCount = findings.filter((f) => f.status === 'WARN').length
    topFindings = findings
      .filter((f) => f.status !== 'PASS')
      .slice(0, 3)
      .map((f) => f.message)
    if (complianceFailCount > 0) complianceStatus = 'fail'
    else if (complianceWarnCount > 0) complianceStatus = 'warn'
    else complianceStatus = 'pass'
  }

  const forecast = scoreProgram(program, athleteProfile ?? null)

  return {
    tss: forecast.tss,
    tes: forecast.tes,
    pcs: forecast.pcs,
    rulesetId,
    rulesetLabel,
    overlayLabel,
    complianceStatus,
    complianceFailCount,
    complianceWarnCount,
    topFindings,
    stampedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  }
}
