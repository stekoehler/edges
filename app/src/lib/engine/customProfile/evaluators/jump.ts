import { parseSingleJump } from '../../../rosterIntel'
import type { CustomProfileRule, ProgramDocument } from '../../../types'
import { jumpPassElements, stripSigns } from '../../complianceHelpers'
import { jumpLegsFromProgram } from '../../jumpVarietyBonus'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

function legsExceedingRotation(code: string, maxAllowed: number): { leg: string; rotations: number }[] {
  const violations: { leg: string; rotations: number }[] = []
  for (const segment of code.split('+')) {
    const leg = segment.trim()
    const parsed = parseSingleJump(leg)
    if (parsed && parsed.rotations > maxAllowed) {
      violations.push({ leg, rotations: parsed.rotations })
    }
  }
  return violations
}

function legsMatchingBlocklist(code: string, blocked: Set<string>): string[] {
  const hits: string[] = []
  if (blocked.has(code)) hits.push(code)
  for (const segment of code.split('+')) {
    const leg = segment.trim()
    if (blocked.has(leg)) hits.push(leg)
  }
  return [...new Set(hits)]
}

function legsOutsideAllowlist(code: string, allowed: Set<string>): string[] {
  const legs: string[] = []
  if (code.includes('+')) {
    for (const segment of code.split('+')) {
      const leg = segment.trim()
      if (leg) legs.push(leg)
    }
  } else {
    legs.push(code)
  }
  return legs.filter((leg) => !allowed.has(leg))
}

export function evaluateJumpAxel(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const required = rule.target?.axelCode ?? '2A'
  const label = rule.message ?? `Must have exactly ${required}`
  // Check every jump leg, not just solo passes — the required axel can legally be embedded
  // as the first leg of a jump combination.
  const count = jumpLegsFromProgram(doc).filter((c) => stripSigns(c) === required).length
  const expected = rule.value ?? 1

  if (rule.effect === 'exact' || rule.effect === 'require') {
    if (count === expected) return [overlayOk(`${label} — ${count} present.`)]
    if (count === 0) return [overlayFail(`${label} — ${required} missing.`)]
    return [overlayFail(`${label} — found ${count}, need exactly ${expected}.`)]
  }

  return [overlayFail(`jump.axel does not support effect ${rule.effect}.`)]
}

export function evaluateJumpRotation(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const maxAllowed = rule.value ?? 3
  const label = rule.message ?? `Maximum ${maxAllowed} rotations per jump leg`
  // All jump passes, not just solo `jump`-typed ones — legsExceedingRotation already splits
  // combo/sequence codes on '+' and checks each leg, but only if it ever receives the code.
  const jumps = jumpPassElements(doc)
  const violating: { code: string; leg: string; rotations: number }[] = []

  for (const event of jumps) {
    const code = event.element!.code
    for (const v of legsExceedingRotation(code, maxAllowed)) {
      violating.push({ code, leg: v.leg, rotations: v.rotations })
    }
  }

  if (!violating.length) return [overlayOk(`${label} — all jumps comply.`)]
  return violating.map((v) =>
    overlayFail(`${label} — ${v.code} includes ${v.rotations} rev (${v.leg}).`),
  )
}

export function evaluateJumpCode(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const codes = rule.target?.codes ?? []
  if (!codes.length) return [overlayFail('jump.code rule requires target.codes.')]

  if (rule.effect === 'require') {
    const label = rule.message ?? `Mandatory jumps: ${codes.join(', ')}`
    // Same reasoning as evaluateJumpAxel — a mandatory code can be satisfied by a combo leg.
    const present = new Set(jumpLegsFromProgram(doc).map(stripSigns))
    const missing = codes.filter((c) => !present.has(c))
    if (!missing.length) return [overlayOk(`${label} — all present.`)]
    return missing.map((c) => overlayFail(`${label} — ${c} missing.`))
  }

  const listMode = rule.target?.listMode ?? 'block'
  const label =
    rule.message ??
    (listMode === 'allow'
      ? `Only permitted jumps: ${codes.join(', ')}`
      : `Forbidden jump codes: ${codes.join(', ')}`)

  const jumps = jumpPassElements(doc)
  const findings: Finding[] = []

  if (listMode === 'allow') {
    const allowed = new Set(codes)
    const violations: { code: string; leg: string }[] = []
    for (const event of jumps) {
      const code = event.element!.code
      for (const leg of legsOutsideAllowlist(code, allowed)) {
        violations.push({ code, leg })
      }
    }
    if (!violations.length) return [overlayOk(`${label} — all jumps comply.`)]
    for (const v of violations) {
      findings.push(overlayFail(`${label} — ${v.code} includes ${v.leg}.`))
    }
    return findings
  }

  const blocked = new Set(codes)
  const hits: { code: string; leg: string }[] = []
  for (const event of jumps) {
    const code = event.element!.code
    for (const leg of legsMatchingBlocklist(code, blocked)) {
      hits.push({ code, leg })
    }
  }
  if (!hits.length) return [overlayOk(`${label} — none present.`)]
  for (const h of hits) {
    findings.push(overlayFail(`${label} — ${h.code} includes ${h.leg}.`))
  }
  return findings
}
