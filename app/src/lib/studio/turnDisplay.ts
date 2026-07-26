/** Turn/step display names from the turns catalogue. */

import { resolveTurnsCatalogue, turnStepOptions } from '../data/registry'
import type { TurnOption } from '../elementCode'

export function turnDisplayName(code: string): string {
  const cat = resolveTurnsCatalogue()
  if (!cat) return code
  const entry = turnStepOptions(cat).find((t) => t.code === code)
  return entry?.name ?? code
}

/** Design bar Detail chip hover — name plus handbook notes when present. */
export function detailOptionTooltip(opt: TurnOption): string {
  const parts = [opt.name]
  const notes = opt.notes?.trim()
  if (notes) parts.push(notes)
  if (opt.difficult) parts.push('counts toward StSq level')
  return parts.join(' — ')
}
