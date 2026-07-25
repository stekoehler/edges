import type { CustomProfileRule, ProgramDocument } from '../../../types'
import { elementsOfTypes } from '../../complianceHelpers'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

export function evaluateElementType(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const types = rule.target?.types ?? []
  if (!types.length) return [overlayFail('element.type rule requires target.types.')]

  const forbidden = new Set(types)
  const label = rule.message ?? `Forbidden element types: ${types.join(', ')}`
  const matches = elementsOfTypes(doc, forbidden)

  if (!matches.length) return [overlayOk(`${label} — none present.`)]
  return matches.map((event) => {
    const code = event.element!.code
    const type = event.element!.type!
    return overlayFail(`${label} — ${code} (${type}).`)
  })
}
