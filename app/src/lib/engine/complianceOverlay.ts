import type { ComplianceOverlay, Finding, ProgramDocument } from '../types'
import { evaluateCustomProfile } from './customProfile/evaluate'

export function checkComplianceOverlay(
  doc: ProgramDocument,
  overlay?: ComplianceOverlay | null,
): Finding[] {
  const active = overlay ?? doc.ruleset?.overlay
  if (!active) return []
  return evaluateCustomProfile(doc, active)
}

export { evaluateCustomProfile, effectiveCustomProfileRules } from './customProfile/evaluate'
export { migrateV1Constraints } from './customProfile/migrateV1'
