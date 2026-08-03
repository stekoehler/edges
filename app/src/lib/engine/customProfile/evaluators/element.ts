import type { CustomProfileRule, ProgramDocument } from '../../../types'
import { elementsOfTypes } from '../../complianceHelpers'
import { overlayFail, overlayOk } from '../findings'
import type { Finding } from '../../../types'

export function evaluateElementType(doc: ProgramDocument, rule: CustomProfileRule): Finding[] {
  const types = rule.target?.types ?? []
  if (!types.length) return [overlayFail('element.type rule requires target.types.')]

  const matches = elementsOfTypes(doc, new Set(types))

  if (rule.effect === 'require') {
    const label = rule.message ?? `Required element types: ${types.join(', ')}`
    const present = new Set(matches.map((e) => e.element!.type!))
    const missing = types.filter((t) => !present.has(t))
    if (!missing.length) return [overlayOk(`${label} — all present.`)]
    return missing.map((t) => overlayFail(`${label} — ${t} missing.`))
  }

  const label = rule.message ?? `Forbidden element types: ${types.join(', ')}`
  if (!matches.length) return [overlayOk(`${label} — none present.`)]
  return matches.map((event) => {
    const code = event.element!.code
    const type = event.element!.type!
    return overlayFail(`${label} — ${code} (${type}).`)
  })
}
