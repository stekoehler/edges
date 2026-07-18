/** Turn/step codes from the ISU turns catalogue — for movement-lane slots. */

import { resolveTurnsCatalogue, turnStepOptions } from '../data/registry'

export function turnCodesFromCatalogue(): string[] {
  const cat = resolveTurnsCatalogue()
  if (!cat) return []
  return turnStepOptions(cat).map((o) => o.code)
}
