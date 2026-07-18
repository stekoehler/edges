/** Turn/step display names from the turns catalogue. */

import { resolveTurnsCatalogue, turnStepOptions } from '../data/registry'

export function turnDisplayName(code: string): string {
  const cat = resolveTurnsCatalogue()
  if (!cat) return code
  const entry = turnStepOptions(cat).find((t) => t.code === code)
  return entry?.name ?? code
}
