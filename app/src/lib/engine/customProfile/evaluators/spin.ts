import { spinCodeHasFeatures } from '../../spinFeatures'
import type { CustomProfileRule, ProgramDocument } from '../../../types'
import { spinCodes } from '../../complianceHelpers'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

export function evaluateSpinFeatures(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const label = rule.message ?? 'No spin features allowed'
  const spins = spinCodes(doc)
  const violating = spins.filter(spinCodeHasFeatures)

  if (!violating.length) return [overlayOk(`${label} — all spins comply.`)]
  return violating.map((code) => overlayFail(`${label} — ${code} uses spin features.`))
}
