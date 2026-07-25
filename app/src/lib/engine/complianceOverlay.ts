import type {
  ComplianceConstraint,
  ComplianceOverlay,
  Finding,
  ProgramDocument,
} from '../types'
import { spinCodeHasFeatures } from './spinFeatures'

function overlayOk(message: string): Finding {
  return { status: 'PASS', message, source: 'overlay' }
}

function overlayFail(message: string): Finding {
  return { status: 'FAIL', message, source: 'overlay' }
}

function checkSpinNoFeatures(
  doc: ProgramDocument,
  constraint: Extract<ComplianceConstraint, { kind: 'spin.noFeatures' }>,
): Finding[] {
  const findings: Finding[] = []
  const label = constraint.message ?? 'No spin features allowed'
  const spins = doc.events
    .filter((e) => e.kind === 'element' && e.element?.type === 'spin')
    .map((e) => e.element!.code)

  const violating = spins.filter(spinCodeHasFeatures)
  if (!violating.length) {
    findings.push(overlayOk(`${label} — all spins comply.`))
    return findings
  }

  for (const code of violating) {
    findings.push(overlayFail(`${label} — ${code} uses spin features.`))
  }
  return findings
}

function checkForbiddenTypes(
  doc: ProgramDocument,
  constraint: Extract<ComplianceConstraint, { kind: 'element.forbiddenTypes' }>,
): Finding[] {
  const findings: Finding[] = []
  const forbidden = new Set(constraint.types)
  const label = constraint.message ?? `Forbidden element types: ${constraint.types.join(', ')}`
  const matches = doc.events.filter(
    (e) => e.kind === 'element' && e.element?.type && forbidden.has(e.element.type),
  )

  if (!matches.length) {
    findings.push(overlayOk(`${label} — none present.`))
    return findings
  }

  for (const event of matches) {
    const code = event.element!.code
    const type = event.element!.type!
    findings.push(overlayFail(`${label} — ${code} (${type}).`))
  }
  return findings
}

function checkConstraint(doc: ProgramDocument, constraint: ComplianceConstraint): Finding[] {
  switch (constraint.kind) {
    case 'spin.noFeatures':
      return checkSpinNoFeatures(doc, constraint)
    case 'element.forbiddenTypes':
      return checkForbiddenTypes(doc, constraint)
    default: {
      const _exhaustive: never = constraint
      return [
        overlayFail(`Unknown overlay constraint kind: ${(_exhaustive as ComplianceConstraint).kind}.`),
      ]
    }
  }
}

export function checkComplianceOverlay(
  doc: ProgramDocument,
  overlay?: ComplianceOverlay | null,
): Finding[] {
  const active = overlay ?? doc.ruleset?.overlay
  if (!active?.constraints?.length) return []

  const findings: Finding[] = []
  for (const constraint of active.constraints) {
    findings.push(...checkConstraint(doc, constraint))
  }
  return findings
}
