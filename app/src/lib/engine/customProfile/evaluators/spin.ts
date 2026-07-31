import { parseSpinCode, type ParsedSpin } from '../../../rosterIntel'
import type { CustomProfileRule, ProgramDocument, SpinFeatureFlag } from '../../../types'
import { spinCodes } from '../../complianceHelpers'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

const ALL_FEATURES: SpinFeatureFlag[] = ['flyIn', 'changeFoot', 'combo']

function spinHasFeature(parsed: ParsedSpin, feature: SpinFeatureFlag): boolean {
  if (feature === 'flyIn') return parsed.flyIn
  if (feature === 'changeFoot') return parsed.changeFoot
  return parsed.type === 'CoSp'
}

function matchesWhen(
  parsed: ParsedSpin,
  when?: { flyIn?: boolean; changeFoot?: boolean },
): boolean {
  if (!when) return true
  if (when.flyIn != null && when.flyIn !== parsed.flyIn) return false
  if (when.changeFoot != null && when.changeFoot !== parsed.changeFoot) return false
  return true
}

function featureLabel(feature: SpinFeatureFlag): string {
  if (feature === 'flyIn') return 'fly-in'
  if (feature === 'changeFoot') return 'change of foot'
  return 'combination spin'
}

function whenLabel(when?: { flyIn?: boolean; changeFoot?: boolean }): string {
  if (when?.changeFoot) return ' on change-of-foot spin'
  if (when?.flyIn) return ' on fly-in spin'
  return ''
}

export function spinBaseKey(code: string): string | null {
  const parsed = parseSpinCode(code)
  if (!parsed) return null
  return `${parsed.type}${parsed.level}`
}

export function evaluateSpinFeatures(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const label = rule.message ?? 'Spin feature rule'
  const features = rule.target?.features?.length ? rule.target.features : ALL_FEATURES
  const when = rule.target?.when
  const effect = rule.effect
  const parsedSpins = spinCodes(doc)
    .map((code) => ({ code, spin: parseSpinCode(code) }))
    .filter((row): row is { code: string; spin: ParsedSpin } => row.spin != null)

  if (effect === 'require') {
    const findings: Finding[] = []
    for (const feature of features) {
      const hasMatch = parsedSpins.some(
        ({ spin }) => matchesWhen(spin, when) && spinHasFeature(spin, feature),
      )
      if (hasMatch) {
        findings.push(overlayOk(`${label} — ${featureLabel(feature)} present.`))
      } else {
        findings.push(overlayFail(`${label} — ${featureLabel(feature)} required but missing.`))
      }
    }
    return findings.length ? findings : [overlayOk(`${label} — satisfied.`)]
  }

  if (effect === 'forbid') {
    const violations: string[] = []
    for (const { code, spin } of parsedSpins) {
      if (!matchesWhen(spin, when)) continue
      for (const feature of features) {
        if (spinHasFeature(spin, feature)) {
          violations.push(`${code} (${featureLabel(feature)}${whenLabel(when)})`)
        }
      }
    }
    if (!violations.length) return [overlayOk(`${label} — all spins comply.`)]
    return violations.map((detail) => overlayFail(`${label} — ${detail}.`))
  }

  return [overlayFail(`spin.features does not support effect ${effect}.`)]
}

export function evaluateSpinCode(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const blocked = new Set(rule.target?.codes ?? [])
  if (!blocked.size) return [overlayFail('spin.code rule requires target.codes.')]
  const label = rule.message ?? `Blocked spins: ${[...blocked].join(', ')}`
  const violations: string[] = []
  for (const code of spinCodes(doc)) {
    const key = spinBaseKey(code)
    if (key && blocked.has(key)) violations.push(code)
  }
  if (!violations.length) return [overlayOk(`${label} — none present.`)]
  return violations.map((code) => overlayFail(`${label} — ${code} is blocked.`))
}
