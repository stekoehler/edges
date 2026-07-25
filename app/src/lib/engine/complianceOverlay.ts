import { parseSingleJump } from '../rosterIntel'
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

function jumpLegsExceedMax(code: string, max: number): { leg: string; rotations: number }[] {
  const violations: { leg: string; rotations: number }[] = []
  for (const segment of code.split('+')) {
    const leg = segment.trim()
    const parsed = parseSingleJump(leg)
    if (parsed && parsed.rotations > max) {
      violations.push({ leg, rotations: parsed.rotations })
    }
  }
  return violations
}

function checkJumpMaxRevolution(
  doc: ProgramDocument,
  constraint: Extract<ComplianceConstraint, { kind: 'jump.maxRevolution' }>,
): Finding[] {
  const findings: Finding[] = []
  const max = constraint.max
  const label = constraint.message ?? `Maximum ${max} rotations per jump leg`
  const jumps = doc.events.filter((e) => e.kind === 'element' && e.element?.type === 'jump')

  const violating: { code: string; leg: string; rotations: number }[] = []
  for (const event of jumps) {
    const code = event.element!.code
    for (const v of jumpLegsExceedMax(code, max)) {
      violating.push({ code, leg: v.leg, rotations: v.rotations })
    }
  }

  if (!violating.length) {
    findings.push(overlayOk(`${label} — all jumps comply.`))
    return findings
  }

  for (const v of violating) {
    findings.push(
      overlayFail(`${label} — ${v.code} includes ${v.rotations} rev (${v.leg}).`),
    )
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
    case 'jump.maxRevolution':
      return checkJumpMaxRevolution(doc, constraint)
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
