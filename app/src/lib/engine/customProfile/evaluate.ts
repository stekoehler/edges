import type { ComplianceOverlay, CustomProfileRule, ProgramDocument } from '../../types'
import type { Finding } from '../../types'
import { evaluateElementType } from './evaluators/element'
import { evaluateDurationTotal } from './evaluators/duration'
import { evaluateJumpAxel, evaluateJumpCode, evaluateJumpRotation } from './evaluators/jump'
import { evaluateSpinCode, evaluateSpinFeatures } from './evaluators/spin'
import { overlayUnknownScope } from './findings'
import { migrateV1Constraints } from './migrateV1'

export function effectiveCustomProfileRules(overlay: ComplianceOverlay): CustomProfileRule[] {
  if (overlay.schemaVersion === 2 && overlay.rules?.length) {
    return overlay.rules
  }
  if (overlay.rules?.length) return overlay.rules
  if (overlay.constraints?.length) return migrateV1Constraints(overlay.constraints)
  return []
}

function evaluateRule(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  switch (rule.scope) {
    case 'duration.total':
      return evaluateDurationTotal(doc, rule)
    case 'jump.axel':
      return evaluateJumpAxel(doc, rule)
    case 'jump.rotation':
      return evaluateJumpRotation(doc, rule)
    case 'jump.code':
      return evaluateJumpCode(doc, rule)
    case 'spin.features':
      return evaluateSpinFeatures(doc, rule)
    case 'spin.code':
      return evaluateSpinCode(doc, rule)
    case 'element.type':
      return evaluateElementType(doc, rule)
    default:
      return overlayUnknownScope(String(rule.scope))
  }
}

export function evaluateCustomProfile(
  doc: ProgramDocument,
  overlay: ComplianceOverlay,
): Finding[] {
  const rules = effectiveCustomProfileRules(overlay)
  if (!rules.length) return []

  const findings: Finding[] = []
  for (const rule of rules) {
    findings.push(...evaluateRule(doc, rule))
  }
  return findings
}
